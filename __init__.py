"""Pilotage's Hermes SDK declarations."""
import importlib.util
from pathlib import Path

from hermes_sdk import Plugin, approval, input, terminal, turn
from hermes_sdk.hooks import AddContext, ReplaceOutput


def _load(name, relative):
    spec = importlib.util.spec_from_file_location(f'pilotage_local_{name}', Path(__file__).resolve().parent / relative)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


sync = _load('buffer_sync', 'buffer_sync.py')
pause = _load('pause', 'dashboard/pilotage_pause.py')
events = _load('events', 'dashboard/pilotage_events.py')
plugin = Plugin()
recorder = None


@plugin.setup
def setup(ctx):
    global recorder
    home = ctx.services.profile_home
    for config in (pause._config, events._paths, sync._config):
        config.host_home = lambda: home
    recorder = events.EventRecorder()
    ctx.on_cleanup(recorder.close)


@plugin.on(input.requested)
def requested(ctx, event):
    recorder.request(request_id=event.request_id, kind=event.kind, session_id=event.session_id, platform=event.platform)


@plugin.on(input.resolved)
def resolved(ctx, event):
    recorder.resolve(request_id=event.request_id, outcome=event.outcome)


@plugin.on(approval.resolved)
def approved(ctx, event):
    recorder.approval(session_id=event.session_id, pattern_key=event.pattern_key, description=event.description, choice=event.choice)


@plugin.on(turn.before_start)
def before_turn(ctx, event):
    result = pause.pre_llm_call()
    return AddContext(result['context']) if result else None


@plugin.on(terminal.transform_output)
def terminal_output(ctx, event):
    result = pause.transform_terminal_output(command=event.command, output=event.output)
    return ReplaceOutput(result) if result is not None else None


plugin.auxiliary_task(sync.TASK, display_name='Pilotage post adaptation',
                      description='Rewrites a planned post for another channel.')


@plugin.rpc('communications.sync')
def communications_sync(ctx, params):
    return sync.start(ctx.services)


@plugin.idle_task('buffer-sync', interval_hours=1, min_idle_hours=0, first_run='immediate')
def buffer_idle(services, run):
    return sync.idle(services)

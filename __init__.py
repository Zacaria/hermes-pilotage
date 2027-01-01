"""Pilotage's Hermes SDK declarations."""
import importlib.util
import subprocess
from pathlib import Path

from hermes_sdk import Plugin, approval, input, terminal, turn
from hermes_sdk.commands import CliArgument, CliResult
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
    recorder = events.EventRecorder(home)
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


def _release():
    import sys
    path = str(Path(__file__).resolve().parent / 'dashboard')
    if path not in sys.path:
        sys.path.insert(0, path)
    return _load('release', 'dashboard/pilotage_release.py')


def _refusal(exc):
    key = getattr(exc, 'key', None)
    if not key:
        return CliResult(str(exc), 1)
    text = _release().message(key, sync._config.load_config()[0]['language'], **exc.params)
    return CliResult(text + (f'\n{exc.detail}' if exc.detail else ''), 1)


@plugin.cli_command('pilotage stage', arguments=(CliArgument('slug'), CliArgument('--deliverable')))
def release_stage(ctx, args):
    try:
        return _release().read(sync._config.data_dir(ctx.services.profile_home), args['slug'], args.get('deliverable'))['stage']
    except (OSError, ValueError) as exc:
        return _refusal(exc)


@plugin.cli_command('pilotage preview', arguments=(CliArgument('slug'), CliArgument('--commit'), CliArgument('--folder'), CliArgument('--deliverable')))
def release_preview(ctx, args):
    try:
        version, url = _release().preview(sync._config.data_dir(ctx.services.profile_home), args['slug'],
                                          args.get('folder'), args.get('commit'), args.get('deliverable'))
        return f'Preview online: {version} {url}'
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        return _refusal(exc)


@plugin.cli_command('pilotage draft', arguments=(CliArgument('slug'), CliArgument('--changelog-file'),
    CliArgument('--try', repeat=True), CliArgument('--commit'), CliArgument('--release-version'), CliArgument('--deliverable')))
def release_draft(ctx, args):
    try:
        if not args.get('changelog_file'):
            raise ValueError('--changelog-file is required')
        changelog = Path(args['changelog_file']).read_text(encoding='utf-8')
        state = _release().draft(sync._config.data_dir(ctx.services.profile_home), args['slug'], changelog,
                                 args.get('try') or (), args.get('commit'), args.get('release_version'), args.get('deliverable'))
        return f"Draft ready: {state['pending']['version']}"
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        return _refusal(exc)

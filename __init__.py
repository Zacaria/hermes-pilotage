"""Register Pilotage's hooks (questions and approvals, paused desks) and its Buffer sync."""
import importlib
import importlib.util
import logging
from pathlib import Path

logger = logging.getLogger(__name__)


def _load(name, relative):
    """A plugin module, whether this file was loaded as a package or by its path."""
    if __package__:
        try:
            return importlib.import_module(f'.{name}', __package__)
        except (ImportError, KeyError):
            pass
    spec = importlib.util.spec_from_file_location(f'pilotage_local_{name.rsplit(".", 1)[-1]}',
                                                  Path(__file__).resolve().parent / relative)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _guard(label, register_one):
    """One refused or unsupported registration must not take the others with it."""
    try:
        register_one()
    except Exception:
        logger.warning('Pilotage: %s not registered', label, exc_info=True)


def _hooks(ctx):
    recorder = _load('dashboard.pilotage_events', 'dashboard/pilotage_events.py').EventRecorder()
    for name, callback in (('on_human_input_request', recorder.request),
                           ('on_human_input_resolved', recorder.resolve),
                           ('post_approval_response', recorder.approval)):
        ctx.register_hook(name, callback)
    if hasattr(ctx, 'on_unload'):
        ctx.on_unload(recorder.close)


def _communications(ctx):
    sync = _load('buffer_sync', 'buffer_sync.py')
    _guard('the post adaptation task', lambda: ctx.register_auxiliary_task(
        sync.TASK, display_name='Pilotage post adaptation',
        description='Rewrites a planned post for another channel.'))
    _guard('the sync request', lambda: ctx.register_rpc(
        'communications.sync', lambda params, *, session_id=None, **kwargs: sync.start(ctx)))
    _guard('the hourly Buffer refresh', lambda: ctx.register_idle_task(
        'buffer-sync', lambda run: sync.idle(ctx), interval_hours=1, min_idle_hours=0, first_run='immediate'))


def _pause_hook(ctx, name):
    pause = _load('dashboard.pilotage_pause', 'dashboard/pilotage_pause.py')
    ctx.register_hook(name, getattr(pause, name))


def register(ctx):
    _guard('the question and approval hooks', lambda: _hooks(ctx))
    for name in ('pre_llm_call', 'transform_terminal_output'):
        _guard(name, lambda name=name: _pause_hook(ctx, name))
    _guard('the Buffer sync', lambda: _communications(ctx))
    return None

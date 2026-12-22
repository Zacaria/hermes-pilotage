"""Record question and approval metadata when the agent host provides hooks."""


def register(ctx):
    if not hasattr(ctx, 'register_hook'):
        return None
    try:
        try:
            from .dashboard.pilotage_events import EventRecorder
        except (ImportError, KeyError):
            import importlib.util
            from pathlib import Path
            spec = importlib.util.spec_from_file_location('pilotage_events_local', Path(__file__).resolve().parent / 'dashboard' / 'pilotage_events.py')
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            EventRecorder = module.EventRecorder
        recorder = EventRecorder()
        for name, callback in (('on_human_input_request', recorder.request),
                               ('on_human_input_resolved', recorder.resolve),
                               ('post_approval_response', recorder.approval)):
            ctx.register_hook(name, callback)
        if hasattr(ctx, 'on_unload'):
            ctx.on_unload(recorder.close)
    except Exception:
        pass
    return None

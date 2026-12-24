"""Pause notices follow the root configuration, even in a named profile."""
import importlib.util
import re
from pathlib import Path

_spec = importlib.util.spec_from_file_location('pilotage_pause_config', Path(__file__).with_name('pilotage_config.py'))
_config = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_config)


def _note():
    try:
        from hermes_constants import get_default_hermes_root
        if _config.read_kanban(get_default_hermes_root() / 'config.yaml').get('max_spawn') != 0:
            return None
        script = Path(__file__).with_name('pilotage_restart.py').resolve()
        return ('Kanban pause active: kanban.max_spawn is 0, so no new card starts and '
                '`hermes kanban dispatch` reporting "Spawned: 0" is expected. Running cards finish normally. '
                'The desks were blocked in Pilotage or a restart is being prepared; this is not a fault: '
                'do not debug it and do not change max_spawn. For a throwaway board only, use '
                f'`hermes kanban dispatch --max 1`. Read the state with `python {script}`.')
    except Exception:
        return None


def pre_llm_call(**kwargs):
    note = _note()
    return {'context': note} if note else None


def transform_terminal_output(command='', output='', **kwargs):
    try:
        if re.search(r'\bkanban\b.*\bdispatch\b', command) and re.search(r'Spawned:\s+0\b|"spawned":\s*\[\]', output):
            note = _note()
            return f'{output}\n{note}' if note else None
    except Exception:
        pass
    return None

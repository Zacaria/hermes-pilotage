"""Read Pilotage settings without exposing credentials; re-read whenever the file changes."""
from copy import deepcopy
import math
import os
import re
import sys
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from ruamel.yaml import YAML
from ruamel.yaml.error import YAMLError

DEFAULTS = {
    'language': 'en', 'timezone': None,
    'goals': {'without_owner': None, 'autonomy': 97, 'correction': 10,
              'parallelism': 1.5, 'relaunch_minutes': 2, 'tokens_per_card': None},
    'queue': {'stale_hours': 2, 'auto': False,
              'restart': {'watcher': None, 'gateway': None, 'machine': False, 'notify': None},
              'idle_card': {'board': 'default', 'assignee': None, 'project': None, 'model': None, 'provider': None}},
    'router': {'provider': None, 'receipts': None, 'session_prefix': ''},
    'owner': {'name': 'user', 'authors': ['user', 'desktop']},
    'requests': {'enabled': False, 'board': 'default', 'assignee': None,
                 'workspace_root': None, 'repos_root': None, 'default_repo': None, 'rule': None, 'transcribe_command': []},
    'products': {'enabled': False, 'board': 'default', 'assignee': None, 'marketing_assignee': None, 'strategy_assignee': None, 'launch_skill': None,
                 'cloudflare': {'account_id': None, 'token_env': 'CLOUDFLARE_API_TOKEN'},
                 'feedback': {'name': 'feedback', 'database_id': None, 'admin_url': None},
                 'gatus': {'url': None}, 'crm': {'board': None, 'card': None, 'url': None}},
    'communications': {'enabled': False, 'organization_id': None, 'channels': {}, 'projects': {},
                       'slots': {'linkedin': '08:15', 'x': '18:30'}, 'validation_state': None,
                       'adapt': False, 'data_dir': None},
}


def read_yaml(text):
    """Plain values, with the YAML 1.1 words Hermes accepts (yes, no). ruamel.yaml comes with Hermes; PyYAML may not."""
    parser = YAML(typ='safe')
    parser.version = (1, 1)
    parser.allow_duplicate_keys = True
    return parser.load(text)


host_home = None
host_data_dir = None


def home():
    return Path(host_home()) if host_home else Path(os.environ.get('HERMES_HOME', '').strip() or '~/.hermes').expanduser()


def root_of(home):
    home = Path(home)
    return home.parent.parent if home.parent.name == 'profiles' else home


# The plugin's data folders, resolved on every call. PILOTAGE_DATA_DIR replaces all of them.
def _override():
    value = os.environ.get('PILOTAGE_DATA_DIR')
    return Path(value).expanduser() if value else None


def state_dir():
    """This profile's plugin data: set-aside projects and project images."""
    if _override():
        return _override()
    return Path(host_data_dir()) if host_data_dir else home() / 'plugin-data' / 'pilotage'


def communications_dir(settings=None):
    """``communications.data_dir`` when set, else this profile's plugin data."""
    configured = (settings or load_config()[0])['communications']['data_dir']
    return _override() or (Path(configured).expanduser() if configured else state_dir())


def shared_dir(root=None):
    """events.db and indicators.db: one folder for all profiles, since every profile's hooks write
    there and one dashboard reads it."""
    if _override():
        return _override()
    return root_of(root or home()) / 'plugin-data' / 'pilotage'


def _merge(default, supplied, warnings, prefix=''):
    if not isinstance(supplied, dict):
        warnings.append(f'{prefix or "config"}: expected mapping')
        return deepcopy(default)
    result = deepcopy(default)
    for key, value in supplied.items():
        if key not in default:
            continue
        name = f'{prefix}.{key}' if prefix else key
        original = default[key]
        if prefix == 'queue.restart' and key in ('watcher', 'gateway') and value is not None and not isinstance(value, str):
            warnings.append(f'{name}: expected a systemd service name')
        elif prefix == 'goals':
            if value is None or (type(value) in (int, float) and math.isfinite(value) and value >= 0):
                result[key] = value
            else:
                warnings.append(f'{name}: expected a number')
        elif isinstance(original, dict):
            if not original and isinstance(value, dict):
                if all(isinstance(k, str) and isinstance(v, str) for k, v in value.items()):
                    result[key] = value.copy()
                else:
                    warnings.append(f'{name}: expected string mapping')
            else:
                result[key] = _merge(original, value, warnings, name)
        elif ((original is None and (value is None or isinstance(value, str))) or
              (original is not None and type(value) is type(original))):
            if isinstance(original, list) and not all(isinstance(v, str) for v in value):
                warnings.append(f'{name}: expected string list')
            else:
                result[key] = value
        else:
            warnings.append(f'{name}: invalid type')
    return result


_cache = {}
_kanban_cache = {}
_effort_cache = {}


def read_effort(path):
    """``agent.reasoning_effort`` of a Hermes config.yaml, or None; each file is parsed again only when it changes."""
    try:
        stat = path.stat()
        key = (stat.st_mtime_ns, stat.st_size, stat.st_ino)
        cached = _effort_cache.get(path)
        if cached is None or cached[0] != key:
            raw = read_yaml(path.read_text(encoding='utf-8'))
            agent = raw.get('agent') if isinstance(raw, dict) else None
            value = agent.get('reasoning_effort') if isinstance(agent, dict) else None
            _effort_cache[path] = (key, value.strip() or None if isinstance(value, str) else None)
        return _effort_cache[path][1]
    except (OSError, UnicodeError, YAMLError, ValueError, TypeError):
        return None


def read_kanban(path=None):
    """The ``kanban`` settings of a Hermes config.yaml, parsed again only when the file changes."""
    path = Path(path) if path is not None else home() / 'config.yaml'
    try:
        stat = path.stat()
        key = (str(path), stat.st_mtime_ns, stat.st_size, stat.st_ino)
        if _kanban_cache.get('key') != key:
            value = read_yaml(path.read_text(encoding='utf-8'))
            if not isinstance(value, dict) or not isinstance(value.get('kanban', {}), dict):
                raise ValueError('invalid kanban configuration')
            _kanban_cache.update(key=key, value=value.get('kanban', {}))
        return deepcopy(_kanban_cache['value'])
    except FileNotFoundError:
        return {}
    except (OSError, UnicodeError, YAMLError, ValueError, TypeError) as exc:
        raise OSError('Unable to read kanban configuration') from exc


def load_config():
    """Settings and warnings, re-read only when the file changes (callers ask several hundred times per request)."""
    path = Path(os.environ.get('PILOTAGE_CONFIG') or home() / 'pilotage.yaml').expanduser()
    try:
        stat = path.stat()
        key = (str(path), stat.st_mtime_ns, stat.st_size)
    except OSError:
        key = (str(path), None, None)
    if _cache.get('key') != key:
        _cache.update(key=key, value=_read(path))
    config, warnings = _cache['value']
    # The cached configuration is shared and read-only; warnings belong to the caller.
    return config, list(warnings)


def _read(path):
    warnings = []
    try:
        raw = read_yaml(path.read_text(encoding='utf-8'))
    except FileNotFoundError:
        raw = {}
    except (OSError, UnicodeError, YAMLError):
        raw = {}
        warnings.append('Unable to read configuration')
    config = _merge(DEFAULTS, raw if raw is not None else {}, warnings)
    restart = config['queue']['restart']
    if sys.platform == 'win32':
        if config['queue']['auto']:
            config['queue']['auto'] = False
            warnings.append('queue.auto: not available on Windows')
        for key in ('watcher', 'gateway', 'machine'):
            if restart[key]:
                restart[key] = False if key == 'machine' else None
                warnings.append(f'queue.restart.{key}: not available on Windows')
    for key in ('watcher', 'gateway'):
        value = restart[key]
        if value is not None and not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9@._-]*\.service', value):
            restart[key] = None
            warnings.append(f'queue.restart.{key}: expected a systemd service name')
    idle = config['queue']['idle_card']
    if not restart['watcher'] and (restart['gateway'] or restart['machine'] or idle['assignee']):
        restart['gateway'] = None
        restart['machine'] = False
        idle['assignee'] = None
        warnings.append('queue: restart gateway, machine and idle card require a watcher')
    if config['language'] not in ('en', 'fr', 'de'):
        config['language'] = 'en'
        warnings.append('language: expected en, fr or de')
    if config['timezone']:
        try:
            ZoneInfo(config['timezone'])
        except (ValueError, ZoneInfoNotFoundError):
            config['timezone'] = None
            warnings.append('timezone: invalid IANA timezone')
    for module, required in (('requests', ('assignee',)), ('products', ('assignee',)),
                             ('communications', ('organization_id', 'channels'))):
        section = config[module]
        if section['enabled'] and any(not section[key] for key in required):
            section['enabled'] = False
            warnings.append(f'{module}: required settings are missing')
    return config, warnings


def queue_view(value):
    """``queue_view`` of plugin.yaml's ``config_schema``, as Hermes's plugin settings store it."""
    for key in ('plugins', 'entries', 'pilotage', 'settings', 'queue_view'):
        value = value.get(key) if isinstance(value, dict) else None
    return value if isinstance(value, str) and value else 'Line'


def timezone_name(config):
    if config['timezone']:
        return config['timezone']
    if sys.platform == 'win32':
        try:
            import ctypes
            buffer = ctypes.create_unicode_buffer(128)
            status = ctypes.c_int(0)
            ctypes.CDLL('icu.dll').ucal_getDefaultTimeZone(buffer, 128, ctypes.byref(status))
            if status.value > 0:
                return 'UTC'
            ZoneInfo(buffer.value)
            return buffer.value
        except (OSError, AttributeError, ValueError, ZoneInfoNotFoundError):
            return 'UTC'
    try:
        local = Path('/etc/localtime').resolve().as_posix().split('/zoneinfo/', 1)[1]
        ZoneInfo(local)
        return local
    except (OSError, IndexError, ValueError, ZoneInfoNotFoundError):
        return 'UTC'

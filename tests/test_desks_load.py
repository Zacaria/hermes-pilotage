"""Load decisions without live machine or configuration effects."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import plugin_api  # noqa: F401 (binds Hermes into the pilotage_* modules, which it reloads: import it first)

# isort: split
import pilotage_load as mod


def test_auto_off_leaves_active_record_and_config_untouched(monkeypatch):
    home = Path(__import__('os').environ['HERMES_HOME'])
    home.mkdir(parents=True, exist_ok=True)
    config = home / 'config.yaml'
    config.write_text('kanban:\n  max_in_progress: 12\n')
    mod.write_record({'settings': dict(mod.DEFAULTS, active=True), 'state': {'limit': 12}})
    record = mod.record_path().read_bytes()
    before = config.read_bytes()
    monkeypatch.setattr(mod, 'measure', lambda: (_ for _ in ()).throw(AssertionError('measured')))
    assert mod.run(True) == 0
    assert config.read_bytes() == before and mod.record_path().read_bytes() == record


@pytest.mark.skipif(sys.platform == 'win32', reason='automatic desks and restarts need Linux')
def test_script_dry_apply_and_corrupt_record_from_root(tmp_path):
    import os
    import subprocess
    home = tmp_path / 'home'
    home.mkdir()
    config = home / 'config.yaml'
    original = '# Keep comment\nkanban:\n  max_in_progress: 10 # keep this\nother: value\n'
    config.write_text(original)
    config.chmod(0o600)
    (home / 'pilotage.yaml').write_text('queue:\n  auto: true\n')
    record = home / 'plugin-data/pilotage/load.json'
    record.parent.mkdir(parents=True)
    record.write_text(json.dumps({'settings': dict(mod.DEFAULTS), 'state': {'limit': 10}}))
    before = record.read_bytes()
    env = {k: v for k, v in os.environ.items() if k != 'PYTHONPATH' and not k.startswith('HERMES_KANBAN_') and k != 'PILOTAGE_CONFIG' and k != 'PILOTAGE_DATA_DIR'}
    env.update(HOME=str(home), HERMES_HOME=str(home))
    script = str(Path(mod.__file__).resolve())
    def run(*args):
        return subprocess.run([sys.executable, script, *args], env=env, cwd='/', capture_output=True, check=False, text=True, timeout=60)
    dry = run()
    assert dry.returncode == 0, dry.stderr
    assert config.read_text() == original and record.read_bytes() == before
    assert not Path(str(record) + '.lock').exists()
    result = run('--apply')
    assert result.returncode == 0, result.stderr
    assert config.read_text() == original.replace('max_in_progress: 10', 'max_in_progress: 16')
    assert config.stat().st_mode & 0o777 == 0o600
    assert 'limit 10 -> 16:' in result.stdout
    record.write_text('{')
    before = config.read_bytes()
    result = run('--apply')
    assert result.returncode == 1
    assert config.read_bytes() == before and record.read_text() == '{'

class LoadLimit(unittest.TestCase):
    def test_saturated_limit_drops_and_keeps_ceiling(self):
        module = mod
        settings, value, state = module.decide(dict(module.DEFAULTS, active=True), {'limit': 16}, 16, (2.2, 0), 1000)
        self.assertEqual(value, 14)
        self.assertEqual(settings['max'], 16)
        self.assertEqual(state['last_drop'], 1000)

    def test_pending_failed_drop_retries_next_pass(self):

        with tempfile.TemporaryDirectory() as tmp:
            record = Path(tmp) / 'record.json'
            record.write_text(json.dumps({'settings': dict(mod.DEFAULTS, active=True), 'state': {'limit': 16}}))
            with mock.patch.object(mod, 'enabled', return_value=True), mock.patch.object(mod, 'record_path', lambda: record), mock.patch.object(mod, 'read_limit', lambda: 16), \
                 mock.patch.object(mod, 'measure', lambda: (2, 0)), mock.patch.object(mod.time, 'time', lambda: 1000), \
                 mock.patch.object(mod, 'patch_limit', side_effect=OSError('conflict')):
                self.assertEqual(mod.run(True), 1)
            pending = json.loads(record.read_text())['state']
            settings, value, _ = mod.decide(dict(mod.DEFAULTS, active=True), pending, 16, (2, 0), 1060)
            self.assertEqual(value, 14)
            self.assertEqual(settings['max'], 16)

    def test_reason_is_a_readable_english_sentence(self):

        reason = mod.decide(dict(mod.DEFAULTS, active=True), {'limit': 16}, 16, (22 / 12, 0), 1000)[2]['reason']
        self.assertEqual(reason, 'The load is 1.83 per processor, above 1.5; the limit goes down.')
        reason = mod.decide(dict(mod.DEFAULTS, active=True), {'limit': 16}, 16, (0.5, 87.34234), 1000)[2]['reason']
        self.assertEqual(reason, 'Swap is at 87 %, above 85 %; the limit goes down.')

    def test_decision_sequences(self):

        s = dict(mod.DEFAULTS, active=True)
        def step(state, limit, measurement, now):
            return mod.decide(s, state, limit, measurement, now)
        _, value, state = step({'limit': 16}, 16, (2, 0), 1000)
        self.assertEqual(value, 14)
        _, value, state = step(state, value, (2, 0), 1299)
        self.assertEqual(value, 14)
        _, value, state = step(state, value, (0.5, 90), 1300)
        self.assertEqual(value, 12)
        _, value, state = step({'limit': 4}, 4, (2, 0), 1000)
        self.assertEqual(value, 4)
        state = {'limit': 10, 'at': 1000, 'calm_since': 1000}
        for now in range(1060, 1541, 60):
            _, value, state = step(state, 10, (0.5, 0), now)
            self.assertEqual(value, 10)
        _, value, state = step(state, 10, (0.5, 0), 1600)
        self.assertEqual(value, 11)
        _, value, state = step({'limit': 16, 'at': 1540, 'calm_since': 1000}, 16, (0.5, 0), 1600)
        self.assertEqual(value, 16)
        _, value, state = step({'limit': 10, 'at': 1000, 'calm_since': 1000}, 10, (0.5, 0), 1600)
        self.assertEqual((value, state['calm_since']), (10, 1600))
        _, value, state = step({'limit': 10, 'calm_since': 900}, 10, None, 1000)
        self.assertEqual((value, state['calm_since']), (10, None))
        adjusted, value, _ = step({'limit': 10}, 3, (1.2, 0), 1000)
        self.assertEqual((adjusted['min'], adjusted['max'], value), (3, 3, 3))
        adjusted, value, _ = step({}, 12, (1.2, 0), 1000)
        self.assertEqual((adjusted['max'], value), (12, 12))
        # Interrupted just after the config write: 14 is ours, not a new ceiling.
        adjusted, value, state = step({'limit': 16, 'pending': [16, 14], 'at': 940}, 14, (2, 0), 1000)
        self.assertEqual((adjusted['max'], value, state['last_drop']), (16, 14, 940))
        _, value, _ = step({'limit': 5}, 5, (2, 0), 1000)
        self.assertEqual(value, 4)
        disabled = dict(s, active=False)
        _, value, _ = mod.decide(disabled, {'limit': 10}, 10, None, 1000)
        self.assertEqual(value, 16)

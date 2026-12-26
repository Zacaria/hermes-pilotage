"""Restart windows with external effects replaced."""
import contextlib
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import plugin_api
import pilotage_restart as mod


def test_commands_use_configured_units_and_notify(monkeypatch, tmp_path):
    import subprocess
    settings = {'watcher': 'example-watcher.service', 'gateway': 'example-gateway.service', 'machine': True, 'notify': None}
    monkeypatch.setattr(mod, '_settings', lambda: settings)
    calls = []
    def run(command, **kwargs):
        calls.append((command, kwargs))
        return subprocess.CompletedProcess(command, 0, stdout='ActiveState=active\nInvocationID=xyz\n')
    monkeypatch.setattr(mod.subprocess, 'run', run)
    assert mod.gateway_id() == 'xyz'
    assert mod.launch('hermes') and mod.launch('vm')
    mod.start_watcher()
    mod.tell('message')
    assert [c[0] for c in calls] == [
        ['systemctl', 'show', 'example-gateway.service', '--property=ActiveState', '--property=InvocationID'],
        ['systemctl', '--no-ask-password', 'restart', 'example-gateway.service'],
        ['systemctl', '--no-ask-password', 'reboot'],
        ['systemctl', '--no-ask-password', 'start', '--no-block', 'example-watcher.service']]
    settings['gateway'] = None
    assert mod.gateway_id() == '' and len(calls) == 4
    settings['notify'] = 'chat'
    monkeypatch.setattr(mod, '_hermes', lambda: 'hermes')
    mod.tell('message')
    assert calls[-1][0] == ['hermes', 'send', '-t', 'chat', 'message']


def test_ask_owner_command_and_languages(monkeypatch):
    import subprocess
    from pilotage_messages import MESSAGES
    card = {'board': 'default', 'assignee': 'user', 'project': None, 'model': None, 'provider': None}
    monkeypatch.setattr(mod, '_card', lambda: card)
    monkeypatch.setattr(mod, '_hermes', lambda: 'hermes')
    calls = []
    def run(command, **kwargs):
        calls.append((command, kwargs))
        return subprocess.CompletedProcess(command, 0, stdout='{"id":"t_example"}')
    monkeypatch.setattr(mod.subprocess, 'run', run)
    for language, target in [('en', []), ('fr', ['hermes'])]:
        monkeypatch.setattr(mod, 'targets', lambda: target)
        monkeypatch.setattr(mod, '_t', lambda key, **values: MESSAGES[language]['desks_' + key].format(**values))
        assert mod.ask_owner(1000) == 't_example'
        command, kwargs = calls[-1]
        kind = 'restart' if target else 'resume'
        assert command == ['hermes', 'kanban', '--board', 'default', 'create', MESSAGES[language]['desks_card_' + kind + '_title'], '--assignee', 'user', '--workspace', 'scratch', '--initial-status', 'blocked', '--idempotency-key', 'pilotage:desks-blocked:1000', '--created-by', 'pilotage', '--json', '--body-file', '-']
        assert kwargs['input'] == MESSAGES[language]['desks_card_' + kind + '_body']
    card.update(project='example', model='example-model', provider='example-provider')
    assert mod.ask_owner(1000) == 't_example'
    assert calls[-1][0][-6:] == ['--project', 'example', '--model', 'example-model', '--provider', 'example-provider']


def test_script_status_from_root(tmp_path):
    import json
    import os
    import subprocess
    home = tmp_path / 'home'
    home.mkdir()
    (home / 'config.yaml').write_text('kanban:\n  max_spawn: 4\n')
    env = {k: v for k, v in os.environ.items() if k != 'PYTHONPATH' and not k.startswith('HERMES_KANBAN_') and k != 'PILOTAGE_CONFIG' and k != 'PILOTAGE_DATA_DIR'}
    env.update(HOME=str(home), HERMES_HOME=str(home))
    result = subprocess.run([sys.executable, str(Path(mod.__file__).resolve())], cwd='/', env=env, capture_output=True, text=True, timeout=60)
    assert result.returncode == 0, result.stderr
    assert json.loads(result.stdout)['active'] is None


def test_real_config_roundtrip_preserves_comments(monkeypatch):
    import os
    home = Path(os.environ['HERMES_HOME'])
    home.mkdir(parents=True, exist_ok=True)
    config = home / 'config.yaml'
    original = '# Keep comment\nkanban:\n  max_spawn: 4 # keep this\nother: value\n'
    config.write_text(original)
    config.chmod(0o600)
    monkeypatch.setattr(mod, 'targets', lambda: ['hermes'])
    monkeypatch.setattr(mod, 'boot_id', lambda: 'b')
    monkeypatch.setattr(mod, 'gateway_id', lambda: 'g')
    monkeypatch.setattr(mod, 'start_watcher', lambda: None)
    monkeypatch.setattr(mod, 'drop_card', lambda card: None)
    monkeypatch.setattr(mod.time, 'time', lambda: 1000)
    mod.prepare('hermes', 2)
    assert mod.read_spawn() == 0
    mod.cancel()
    assert mod.read_spawn() == 4
    assert config.read_text() == original and config.stat().st_mode & 0o777 == 0o600

class RestartWindow(unittest.TestCase):
    def setUp(self):
        patch = mock.patch.object(mod.time, 'time', return_value=1000)
        patch.start(); self.addCleanup(patch.stop)

    def test_prepare_and_cancel_restore_previous_limit(self):
        with tempfile.TemporaryDirectory() as tmp:
            value = [4]
            def set_spawn(old, new):
                if value[0] != old:
                    return False
                value[0] = new
                return True
            with mock.patch.object(mod, 'targets', return_value=['hermes', 'vm']), mock.patch.object(mod, 'record_path', return_value=Path(tmp) / 'record.json'), \
                 mock.patch.object(mod, 'read_spawn', side_effect=lambda: value[0]), \
                 mock.patch.object(mod, 'set_spawn', side_effect=set_spawn), \
                 mock.patch.object(mod, 'gateway_id', return_value='gateway'), \
                 mock.patch.object(mod, 'boot_id', return_value='boot'), \
                 mock.patch.object(mod, 'start_watcher'):
                mod.prepare('hermes', 2)
                self.assertEqual(value[0], 0)
                self.assertEqual(mod.read_record()['active']['previous'], 4)
                mod.cancel()
                self.assertEqual(value[0], 4)
                self.assertEqual(mod.read_record()['last']['outcome'], 'cancelled')

    def test_idle_requires_90_seconds_and_failed_launch_restores(self):
        with tempfile.TemporaryDirectory() as tmp:
            value = [5]
            def set_spawn(old, new):
                if value[0] != old: return False
                value[0] = new
                return True
            with mock.patch.object(mod, 'targets', return_value=['hermes', 'vm']), mock.patch.object(mod, 'record_path', return_value=Path(tmp) / 'record.json'), \
                 mock.patch.object(mod, 'read_spawn', side_effect=lambda: value[0]), \
                 mock.patch.object(mod, 'set_spawn', side_effect=set_spawn), \
                 mock.patch.object(mod, 'gateway_id', return_value='g'), mock.patch.object(mod, 'boot_id', return_value='b'), \
                 mock.patch.object(mod, 'start_watcher'), mock.patch.object(mod, 'running_cards', return_value=(0, None)), \
                 mock.patch.object(mod, 'launch', return_value=False) as launch, mock.patch.object(mod, 'tell') as tell, \
                 mock.patch.object(mod.time, 'time', return_value=1000):
                mod.prepare('hermes', 2)
                self.assertTrue(mod.step(1010)); self.assertTrue(mod.step(1099)); launch.assert_not_called()
                self.assertFalse(mod.step(1100)); self.assertEqual(value[0], 5)
                self.assertEqual(mod.read_record()['last']['outcome'], 'failed'); tell.assert_called_once()

    def test_running_and_unknown_never_launch_and_expire(self):
        with tempfile.TemporaryDirectory() as tmp:
            value = [None]
            def set_spawn(old, new):
                if value[0] != old: return False
                value[0] = new
                return True
            with mock.patch.object(mod, 'targets', return_value=['hermes', 'vm']), mock.patch.object(mod, 'record_path', return_value=Path(tmp) / 'record.json'), \
                 mock.patch.object(mod, 'read_spawn', side_effect=lambda: value[0]), mock.patch.object(mod, 'set_spawn', side_effect=set_spawn), \
                 mock.patch.object(mod, 'boot_id', return_value='b'), mock.patch.object(mod, 'start_watcher'), \
                 mock.patch.object(mod, 'running_cards', side_effect=[(1, 1), None]), mock.patch.object(mod, 'launch') as launch, \
                 mock.patch.object(mod, 'tell') as tell, mock.patch.object(mod.time, 'time', return_value=1000):
                mod.prepare('vm', .25)
                self.assertTrue(mod.step(1010)); self.assertTrue(mod.step(1200)); self.assertFalse(mod.step(1900))
                self.assertIsNone(value[0]); launch.assert_not_called(); tell.assert_called_once()
                self.assertEqual(mod.read_record()['last']['outcome'], 'expired')


class Window(unittest.TestCase):
    """One window on a throwaway record; the configured limit is `self.spawn[0]`."""

    def setUp(self):
        self.mod = mod
        clock = mock.patch.object(mod.time, 'time', return_value=1000)
        clock.start(); self.addCleanup(clock.stop)
        tmp = tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.spawn, self.boot, self.gateway = [12], ['b1'], ['g1']
        self.effects = {name: mock.Mock(return_value=True) for name in ('launch', 'tell', 'start_watcher')}
        for name, value in {
            'targets': lambda: ['hermes', 'vm'], 'record_path': lambda: self.home / 'record.json', 'read_spawn': lambda: self.spawn[0],
            'set_spawn': self.set_spawn, 'boot_id': lambda: self.boot[0], 'gateway_id': lambda: self.gateway[0],
            'running_cards': lambda: (0, None), **self.effects}.items():
            patch = mock.patch.object(self.mod, name, value); patch.start(); self.addCleanup(patch.stop)

    def set_spawn(self, old, new):
        if self.spawn[0] != old:
            return False
        self.spawn[0] = new
        return True

    def last(self):
        return self.mod.read_record()['last']['outcome']

    def restarting(self, target):
        self.mod.prepare(target, 2)
        now = self.mod.time.time()
        self.assertTrue(self.mod.step(now)); self.assertTrue(self.mod.step(now + 91))
        self.effects['launch'].assert_called_once_with(target)
        return now + 91

    def test_vm_reboot_restores_the_limit(self):
        now = self.restarting('vm')
        self.assertEqual(self.spawn[0], 0)
        self.boot[0] = 'b2'
        self.assertFalse(self.mod.step(now + 60))
        self.assertEqual((self.spawn[0], self.last()), (12, 'done'))

    def test_unplanned_vm_reboot_while_waiting_restores_the_limit(self):
        self.mod.prepare('hermes', 2)
        self.boot[0] = 'b2'
        self.assertFalse(self.mod.step(self.mod.time.time()))
        self.assertEqual((self.spawn[0], self.last()), (12, 'done'))
        self.effects['launch'].assert_not_called()

    def test_hermes_restart_restores_once_the_gateway_is_back(self):
        now = self.restarting('hermes')
        self.gateway[0] = ''
        self.assertTrue(self.mod.step(now + 5)); self.assertEqual(self.spawn[0], 0)
        self.gateway[0] = 'g2'
        self.assertFalse(self.mod.step(now + 25))
        self.assertEqual((self.spawn[0], self.last()), (12, 'done'))

    def test_restart_that_never_comes_fails_and_restores(self):
        now = self.restarting('vm')
        self.assertTrue(self.mod.step(now + 600)); self.assertFalse(self.mod.step(now + 601))
        self.assertEqual((self.spawn[0], self.last()), (12, 'failed'))

    def test_only_one_window_and_never_over_someone_elses_pause(self):
        self.mod.prepare('hermes', 2)
        with self.assertRaises(self.mod.Conflict): self.mod.prepare('vm', 2)
        self.mod.cancel()
        self.spawn[0] = 0
        with self.assertRaises(self.mod.Conflict): self.mod.prepare('vm', 2)
        self.assertEqual(self.spawn[0], 0)
        with self.assertRaises(self.mod.Conflict): self.mod.cancel()

    def test_no_cancel_once_the_restart_left(self):
        self.restarting('vm')
        with self.assertRaises(self.mod.Conflict): self.mod.cancel()
        self.assertEqual(self.spawn[0], 0)

    def test_expired_wait_restores_when_gateway_lookup_fails(self):
        self.mod.prepare('hermes', 2)
        deadline = self.mod.read_record()['active']['deadline']
        with mock.patch.object(self.mod, 'gateway_id', side_effect=OSError('unavailable')):
            self.assertFalse(self.mod.step(deadline))
        self.assertEqual((self.spawn[0], self.last()), (12, 'expired'))
        self.assertIsNone(self.mod.read_record()['active'])
        self.effects['launch'].assert_not_called()
        self.effects['tell'].assert_called_once()

    def test_gateway_lookup_failure_before_deadline_keeps_waiting(self):
        self.mod.prepare('hermes', 2)
        deadline = self.mod.read_record()['active']['deadline']
        with mock.patch.object(self.mod, 'gateway_id', side_effect=OSError('unavailable')):
            with self.assertRaises(OSError):
                self.mod.step(deadline - 1)
        self.assertEqual(self.spawn[0], 0)
        self.assertEqual(self.mod.read_record()['active']['state'], 'waiting')
        self.effects['launch'].assert_not_called()
        self.effects['tell'].assert_not_called()

    def test_limit_changed_elsewhere_is_kept(self):
        self.mod.prepare('hermes', 2)
        self.spawn[0] = 5
        self.assertFalse(self.mod.step(self.mod.time.time()))
        self.assertEqual((self.spawn[0], self.last()), (5, 'changed'))

    def test_pause_set_by_someone_else_during_prepare_is_kept(self):
        def beaten(old, new):
            self.spawn[0] = 0
            return False
        with mock.patch.object(self.mod, 'set_spawn', beaten), self.assertRaises(OSError):
            self.mod.prepare('hermes', 2)
        self.assertEqual(self.spawn[0], 0)
        self.assertIsNone(self.mod.read_record()['active'])

    def test_failed_restore_is_retried(self):
        self.mod.prepare('hermes', 2)
        with mock.patch.object(self.mod, 'set_spawn', side_effect=OSError), self.assertRaises(OSError):
            self.mod.cancel()
        self.assertEqual((self.spawn[0], self.mod.read_record()['active']['state']), (0, 'restoring'))
        self.assertFalse(self.mod.step(self.mod.time.time()))
        self.assertEqual((self.spawn[0], self.last()), (12, 'cancelled'))

    def test_watcher_that_cannot_start_lifts_the_pause(self):
        self.effects['start_watcher'].side_effect = OSError
        with self.assertRaises(OSError): self.mod.prepare('hermes', 2)
        self.assertEqual(self.spawn[0], 12)


class RunningCards(unittest.TestCase):
    def test_counts_every_board_and_refuses_an_unreadable_one(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch('hermes_cli.kanban_db.kanban_home', return_value=Path(tmp) / '.hermes'), mock.patch('hermes_cli.kanban_db.boards_root', return_value=Path(tmp) / '.hermes/kanban/boards'):
            root = Path(tmp) / '.hermes'
            for name, started in (('', 50), ('kanban/boards/a', 20), ('kanban/boards/_archived', None)):
                (root / name).mkdir(parents=True, exist_ok=True)
                with contextlib.closing(sqlite3.connect(root / name / 'kanban.db')) as db:
                    if started:
                        db.executescript('CREATE TABLE tasks(id,status,started_at,current_run_id);CREATE TABLE task_runs(id,started_at);')
                        db.execute("INSERT INTO tasks VALUES('t','running',?,NULL)", (started,))
                        db.execute("INSERT INTO tasks VALUES('u','ready',1,NULL)"); db.commit()
            self.assertEqual(mod.running_cards(), (2, 20))
            (root / 'kanban/boards/a/kanban.db').write_text('not a database, long enough to be read as one' * 40)
            self.assertIsNone(mod.running_cards(), 'an unknown count must never look idle')



"""Desk settings with the real config writer and isolated external effects."""
import importlib.util
import os
import sys
import threading
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import plugin_api
import pilotage_load as load_limit
import pilotage_restart as restart_window
import pilotage_slots as slots

AUTO = {'min': 4, 'max': 16, 'drop': 2, 'high': 1.5, 'swap': 85, 'rise': 1, 'calm': 10, 'low': 1.0}

class Slots(unittest.TestCase):
    def setUp(self):
        self.home = Path(os.environ['HERMES_HOME']); self.home.mkdir(parents=True, exist_ok=True)
        (self.home / 'pilotage.yaml').write_text('queue:\n  auto: true\n  restart:\n    watcher: example-watcher.service\n    gateway: example-gateway.service\n    machine: true\n  idle_card:\n    assignee: user\n')
        self.config = self.home / 'config.yaml'
        self.write('kanban:\n  max_spawn: 12 # cap\n  max_in_progress: 12\nother: keep\n')
        self.boot, self.gateway, self.cards, self.load, self.now = 'b1', 'g1', 2, (0.5, 10), 1000.0
        self.effects = {name: mock.Mock(return_value=value) for name, value in
                        {'launch': True, 'tell': None, 'start_watcher': None, 'ask_owner': 't_card', 'drop_card': None}.items()}
        self.card_dropped = threading.Event()
        self.effects['drop_card'].side_effect = lambda card: self.card_dropped.set()
        for target, name, value in [(load_limit, 'measure', lambda: self.load),
                                    *((restart_window, n, f) for n, f in {
                                        'boot_id': lambda: self.boot, 'gateway_id': lambda: self.gateway,
                                        'running_cards': lambda: None if self.cards is None else (self.cards, None), **self.effects}.items()),
                                    *((m.time, 'time', lambda: self.now) for m in (slots,))]:
            patch = mock.patch.object(target, name, value); patch.start(); self.addCleanup(patch.stop)
        load_limit.record_path().parent.mkdir(parents=True, exist_ok=True)
        self.record({'active': False, **AUTO, 'max': 12, 'min': 8}, {'limit': 12})

    def write(self, text): self.config.write_text(text)

    def record(self, settings, state): load_limit.write_record({'settings': settings, 'state': state})

    def kanban(self):
        import yaml
        return yaml.safe_load(self.config.read_text())['kanban']

    def settings(self):
        import pilotage_queue
        return pilotage_queue.settings()[0]

    def status(self): return slots.status(self.settings(), self.cards)

    def resume(self, revision):
        return slots.change({'action': 'resume', 'revision': revision}, self.settings, lambda: self.cards)

    def set(self, **params):
        return slots.change({'action': 'set', 'revision': self.status()['revision'], **params}, self.settings, lambda: self.cards)

    def ok(self, answer):
        self.assertTrue(answer['ok'], answer); return answer['status']

    def block(self, *plan):
        return self.ok(self.set(mode='blocked', restart={'target': plan[0], 'resume': plan[1]} if plan else None))

    def step(self, seconds=20):
        self.now += seconds; return restart_window.step(self.now)

    def idle(self):
        self.cards = 0; self.step(); self.step(91)

    def test_no_watcher_block_and_resume(self):
        (self.home / 'pilotage.yaml').write_text('queue:\n  auto: false\n')
        with mock.patch.object(restart_window, 'boot_id') as boot:
            self.block()
            self.assertEqual(self.kanban()['max_spawn'], 0)
            self.ok(self.resume(self.status()['revision']))
            self.assertEqual(self.kanban()['max_spawn'], 12)
            boot.assert_not_called()
            self.effects['start_watcher'].assert_not_called()

    def test_unavailable_auto_and_targets_are_invalid(self):
        (self.home / 'pilotage.yaml').write_text('queue:\n  auto: false\n')
        before = self.config.read_bytes()
        self.assertEqual(self.set(mode='auto', auto=AUTO)['error'], 'invalid')
        for target in ('hermes', 'vm'):
            self.assertEqual(self.set(mode='blocked', restart={'target': target, 'resume': True})['error'], 'invalid')
        self.assertEqual(self.config.read_bytes(), before)

    def test_unreadable_records_status_and_change(self):
        for module in (load_limit, restart_window):
            path = module.record_path()
            original = path.read_bytes() if path.exists() else None
            path.write_text('{')
            before = self.config.read_bytes()
            status = self.status()
            self.assertIn('revision', status)
            answer = slots.change({'action': 'set', 'revision': status['revision'], 'mode': 'fixed', 'count': 5}, self.settings, lambda: self.cards)
            self.assertEqual(answer['error'], 'failed')
            self.assertEqual(self.config.read_bytes(), before)
            if original is None: path.unlink()
            else: path.write_bytes(original)

    def test_fixed_writes_both_keys_and_keeps_the_rest(self):
        status = self.ok(self.set(mode='fixed', count=6))
        self.assertEqual((status['mode'], status['limit']), ('fixed', 6))
        self.assertEqual(self.kanban(), {'max_spawn': 6, 'max_in_progress': 6})
        self.assertIn('# cap', self.config.read_text()); self.assertIn('other: keep', self.config.read_text())
        load_limit.run(True); self.assertEqual(self.kanban()['max_in_progress'], 6)

    def test_auto_applies_its_bounds_at_once_and_fixed_remembers_them(self):
        status = self.ok(self.set(mode='auto', auto={**AUTO, 'max': 10}))
        self.assertEqual((status['mode'], status['limit'], self.kanban()['max_spawn']), ('auto', 10, 10))
        self.assertTrue(load_limit.read_record()['state']['reason'])
        status = self.ok(self.set(mode='fixed', count=3))
        self.assertEqual((status['auto']['min'], status['auto']['max']), (4, 10))
        load_limit.run(True); self.assertEqual((self.kanban()['max_in_progress'], self.status()['auto']['max']), (3, 10))

    def test_auto_raises_the_board_cap_too(self):
        self.record({'active': True, **AUTO}, {'limit': 12, 'at': self.now, 'calm_since': self.now - 600})
        with mock.patch.object(load_limit.time, 'time', lambda: self.now + 60): load_limit.run(True)
        self.assertEqual(self.kanban(), {'max_spawn': 13, 'max_in_progress': 13})
        self.write(self.config.read_text().replace('max_spawn: 13', 'max_spawn: 5'))
        with mock.patch.object(load_limit.time, 'time', lambda: self.now + 120): load_limit.run(True)
        self.assertEqual(self.kanban()['max_spawn'], 13, 'a lower cap would hold the automatic mode back')

    def test_auto_never_lifts_a_block_and_resume_gives_the_limit_it_reached(self):
        self.ok(self.set(mode='auto', auto=AUTO)); before = self.block()
        self.assertEqual((before['mode'], before['block']['before']), ('blocked', {'mode': 'auto', 'limit': 12}))
        self.load = (3, 0)
        for minute in (1, 6, 12): 
            with mock.patch.object(load_limit.time, 'time', lambda: self.now + 60 * minute): load_limit.run(True)
        self.assertEqual(self.kanban(), {'max_spawn': 0, 'max_in_progress': 6})
        status = self.ok(self.resume(self.status()['revision']))
        self.assertEqual((status['mode'], self.kanban()), ('auto', {'max_spawn': 6, 'max_in_progress': 6}))

    def test_block_survives_restarts_until_resumed(self):
        self.block(); self.gateway = 'g2'; self.assertTrue(self.step()); self.boot = 'b2'; self.gateway = ''; self.assertTrue(self.step())
        self.gateway = 'g3'; self.assertTrue(self.step(3 * 86400))
        status = self.status()
        self.assertEqual((status['mode'], status['block']['phase'], self.kanban()['max_spawn']), ('blocked', 'held', 0))
        self.assertTrue(status['block']['restarted_at'])
        self.assertEqual(self.kanban()['max_in_progress'], 12, 'never max_in_progress 0')
        self.assertEqual(self.ok(self.resume(status['revision']))['mode'], 'fixed')
        self.assertEqual(self.kanban(), {'max_spawn': 12, 'max_in_progress': 12})

    def test_restart_and_resume_after_the_last_card_even_from_a_new_process(self):
        self.block('hermes', True); self.step(3600); self.effects['launch'].assert_not_called()
        self.cards = None; self.step(3600); self.effects['launch'].assert_not_called()
        self.idle(); self.effects['launch'].assert_called_once_with('hermes')
        self.assertEqual(self.status()['block']['phase'], 'restarting')
        self.assertEqual(self.set(mode='blocked', restart=None)['error'], 'restarting')
        self.gateway = 'g2'
        spec = importlib.util.spec_from_file_location('after_restart', restart_window.__file__)
        later = importlib.util.module_from_spec(spec); spec.loader.exec_module(later)
        for name in ('boot_id', 'gateway_id', 'running_cards', 'tell', 'drop_card'): setattr(later, name, getattr(restart_window, name))
        self.assertFalse(later.step(self.now + 30))
        self.assertEqual((self.status()['mode'], self.kanban()['max_spawn']), ('fixed', 12))

    def test_restart_button_stays_blocked(self):
        self.block(); self.idle(); self.step(); self.block('hermes', False); self.step(); self.effects['launch'].assert_called_once_with('hermes')
        self.gateway = 'g2'; self.assertTrue(self.step())
        block = self.status()['block']
        self.assertEqual((block['phase'], block['restart'], self.kanban()['max_spawn']), ('held', None, 0)); self.assertTrue(block['restarted_at'])

    def test_failed_restart_stays_blocked_says_so_and_can_be_retried(self):
        self.effects['launch'].return_value = False
        self.block('hermes', True); self.idle()
        block = self.status()['block']
        self.assertEqual((block['phase'], block['error'], block['restart']), ('held', 'launch_failed', {'target': 'hermes', 'resume': True}))
        self.assertEqual(self.kanban()['max_spawn'], 0); self.effects['tell'].assert_called_once()
        self.effects['launch'].return_value = True
        self.assertIsNone(self.block('hermes', True)['block']['error']); self.step()
        with mock.patch.object(restart_window, 'gateway_id', side_effect=OSError): self.step(601)
        self.assertEqual((self.status()['block']['error'], self.kanban()['max_spawn']), ('timeout', 0))
        self.block('hermes', True); self.step(); self.gateway = 'g2'; self.assertFalse(self.step())
        self.assertEqual(self.kanban()['max_spawn'], 12)

    def test_plan_changes_while_cards_run(self):
        since = self.block('hermes', True)['block']['since']; self.now += 60
        self.assertIsNone(self.block()['block']['restart']); status = self.block('vm', True)
        self.assertEqual((status['block']['since'], status['block']['restart']['target']), (since, 'vm'))
        self.idle(); self.effects['launch'].assert_called_once_with('vm')

    def test_another_setting_lifts_the_block(self):
        self.block(); self.assertEqual(self.ok(self.set(mode='fixed', count=5))['mode'], 'fixed')
        self.assertEqual(self.kanban(), {'max_spawn': 5, 'max_in_progress': 5}); self.assertFalse(self.step())

    def test_no_board_cap_before_means_none_after(self):
        self.write('kanban:\n  max_in_progress: 12\n'); self.block(); self.assertEqual(self.kanban()['max_spawn'], 0)
        self.ok(self.resume(self.status()['revision'])); self.assertEqual(self.kanban(), {'max_in_progress': 12})

    def test_a_lower_board_cap_comes_back_as_it_was(self):
        self.write('kanban:\n  max_spawn: 4\n  max_in_progress: 12\n'); self.block()
        self.ok(self.resume(self.status()['revision'])); self.assertEqual(self.kanban(), {'max_spawn': 4, 'max_in_progress': 12})

    def test_pause_set_by_hand_is_adopted(self):
        self.write('kanban:\n  max_spawn: 0\n  max_in_progress: 12\n')
        self.assertIsNone(self.status()['block']['since'])
        self.ok(self.resume(self.status()['revision'])); self.assertEqual(self.kanban()['max_spawn'], 12)

    def test_one_card_for_the_owner_when_nothing_runs(self):
        self.block(); self.step(3600); self.effects['ask_owner'].assert_not_called()
        self.effects['ask_owner'].return_value = None; self.idle(); self.effects['ask_owner'].assert_called_once()
        self.effects['ask_owner'].return_value = 't_card'; self.step(91); self.step(91); self.step(91)
        self.assertEqual(self.effects['ask_owner'].call_count, 2, 'asked again after a refusal, then once')
        self.ok(self.resume(self.status()['revision']))
        self.assertTrue(self.card_dropped.wait(2))
        self.effects['drop_card'].assert_called_with('t_card')

    def test_a_block_that_cannot_be_followed_changes_nothing(self):
        self.effects['start_watcher'].side_effect = OSError
        answer = self.set(mode='blocked', restart=None)
        self.assertEqual((answer['error'], answer['status']['mode'], self.kanban()['max_spawn']), ('failed', 'fixed', 12))
        self.assertIsNone(restart_window.read_record()['active'])

    def test_refused_config_write_changes_nothing(self):
        before = load_limit.read_record()
        with mock.patch.object(slots, 'write_kanban', side_effect=OSError): answer = self.set(mode='fixed', count=3)
        self.assertEqual((answer['error'], load_limit.read_record()), ('failed', before))

    def test_stale_and_invalid_requests(self):
        old = self.status()['revision']; self.ok(self.set(mode='fixed', count=6))
        self.assertEqual(slots.change({'action': 'set', 'revision': old, 'mode': 'fixed', 'count': 9}, self.settings, lambda: self.cards)['error'], 'changed')
        for bad in ({'count': 0}, {'count': 65}, {'count': True}, {'count': 5, 'x': 1}):
            self.assertEqual(self.set(mode='fixed', **bad)['error'], 'invalid', bad)
        for plan in ({'target': 'rm -rf', 'resume': True}, {'target': ['vm'], 'resume': True}, {'target': 'vm'}, 'vm', {'target': 'vm', 'resume': 1}):
            self.assertEqual(self.set(mode='blocked', restart=plan)['error'], 'invalid', plan)
        for auto in ({**AUTO, 'min': 20}, {**AUTO, 'active': False}, {'min': 1}, None):
            self.assertEqual(self.set(mode='auto', auto=auto)['error'], 'invalid', auto)
        self.assertEqual(slots.change({}, self.settings, lambda: self.cards)['error'], 'invalid')
        self.assertEqual(self.kanban(), {'max_spawn': 6, 'max_in_progress': 6})


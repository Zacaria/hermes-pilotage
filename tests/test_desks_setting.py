"""Desk settings with the real config writer and isolated external effects."""
import os
import sys
import threading
import unittest
from pathlib import Path
from unittest import mock

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import plugin_api  # noqa: F401 (binds Hermes into the pilotage_* modules, which it reloads: import it first)

# isort: split
import pilotage_block as restart_window
import pilotage_load as load_limit
import pilotage_slots as slots

AUTO = {'min': 4, 'max': 16, 'drop': 2, 'high': 1.5, 'swap': 85, 'rise': 1, 'calm': 10, 'low': 1.0}

@pytest.mark.skipif(sys.platform == 'win32', reason='automatic desks and restarts need Linux')
class Slots(unittest.TestCase):
    def setUp(self):
        self.home = Path(os.environ['HERMES_HOME']); self.home.mkdir(parents=True, exist_ok=True)
        (self.home / 'pilotage.yaml').write_text('queue:\n  auto: true\n  restart:\n    watcher: example-watcher.service\n    gateway: example-gateway.service\n    machine: true\n  idle_card:\n    assignee: user\n')
        self.config = self.home / 'config.yaml'
        self.write('kanban:\n  max_spawn: 12 # cap\n  max_in_progress: 12\nother: keep\n')
        self.boot, self.gateway, self.cards, self.load, self.now = 'b1', 'g1', 2, (0.5, 10), 1000.0
        self.effects = {name: mock.Mock(return_value=value) for name, value in
                        {'ask_owner': 't_card', 'drop_card': None}.items()}
        self.card_dropped = threading.Event()
        self.effects['drop_card'].side_effect = lambda card: self.card_dropped.set()
        for target, name, value in [(load_limit, 'measure', lambda: self.load),
                                    *((restart_window, n, f) for n, f in {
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

    def block(self):
        return self.ok(self.set(mode='blocked'))

    def step(self, seconds=20):
        self.now += seconds; return restart_window.step(self.now)

    def idle(self):
        self.cards = 0; self.step(); self.step(91)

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
            with mock.patch.object(load_limit.time, 'time', lambda: self.now + 60 * minute): load_limit.run(True)  # noqa: B023 (called in this turn)
        self.assertEqual(self.kanban(), {'max_spawn': 0, 'max_in_progress': 6})
        status = self.ok(self.resume(self.status()['revision']))
        self.assertEqual((status['mode'], self.kanban()), ('auto', {'max_spawn': 6, 'max_in_progress': 6}))

    def test_another_setting_lifts_the_block(self):
        self.block(); self.assertEqual(self.ok(self.set(mode='fixed', count=5))['mode'], 'fixed')
        self.assertEqual(self.kanban(), {'max_spawn': 5, 'max_in_progress': 5}); self.assertIsNone(self.step())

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


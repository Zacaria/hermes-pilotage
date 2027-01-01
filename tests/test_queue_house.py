"""Queue house activity against disposable session stores."""
import json
import sqlite3
import time

import pytest
from hermes_cli import kanban_db as kb
from hermes_cli import kanban_db_connect as kbc
from test_pilotage_api import create


@pytest.mark.parametrize('tool,expected', [
    ('patch', 'write'), ('terminal', 'run'), ('search_files', 'read'),
    ('browser_exec', 'browse'), ('delegate_task', 'delegate'), ('unknown', 'run'),
])
def test_activity_mapping(env, tool, expected):
    client, _ = env
    db = kb.kanban_home() / 'state.db'
    with sqlite3.connect(db) as state:
        state.execute('CREATE TABLE messages (id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, tool_name TEXT, tool_calls TEXT, timestamp REAL)')
        state.execute('INSERT INTO messages(session_id,role,tool_name,timestamp) VALUES (?, ?, ?, ?)', ('s', 'tool', tool, time.time()))
        state.execute('INSERT INTO messages(session_id,role,tool_name,timestamp) VALUES (?, ?, ?, ?)', ('s', 'tool', 'kanban_heartbeat', time.time()))
    tid = create()
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (tid,))
        conn.execute("INSERT INTO task_events(task_id,kind,payload,created_at) VALUES (?, 'owner_admitted', ?, ?)",
                     (tid, json.dumps({'db': str(db), 'session_id': 's'}), int(time.time())))
    assert client.get('/queue').json()['house']['work'][0]['activity'] == expected


def test_open_cards_include_cached_planned_model(env, monkeypatch):
    import pilotage_queue
    calls = []
    def lookup(task):
        calls.append((task.assignee, task.model_override, task.provider_override))
        return (task.model_override or 'example-sonnet', None)
    monkeypatch.setattr(pilotage_queue, 'model_for', lookup)
    for status in ('running', 'ready', 'blocked', 'scheduled'):
        tid = create(assignee='alex')
        with kbc.connect_closing(board='default') as conn:
            conn.execute('UPDATE tasks SET status=? WHERE id=?', (status, tid))
    house = env[0].get('/queue').json()['house']
    cards = house['work'] + house['ready'] + house['mine'] + house['blocked'] + house['scheduled']['next']
    assert len(cards) == 4
    assert all(card['planned_model'] == 'example-sonnet' for card in cards)
    assert len(calls) == 1


def test_activity_ignores_a_store_outside_the_hermes_root(env, tmp_path_factory):
    client, _ = env
    db = tmp_path_factory.mktemp('elsewhere') / 'state.db'
    with sqlite3.connect(db) as state:
        state.execute('CREATE TABLE messages (id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, tool_name TEXT, tool_calls TEXT, timestamp REAL)')
        state.execute('INSERT INTO messages(session_id,role,tool_name,timestamp) VALUES (?, ?, ?, ?)', ('s', 'tool', 'patch', time.time()))
    tid = create()
    with kbc.connect_closing(board='default') as conn:
        conn.execute("UPDATE tasks SET status='running' WHERE id=?", (tid,))
        conn.execute("INSERT INTO task_events(task_id,kind,payload,created_at) VALUES (?, 'owner_admitted', ?, ?)",
                     (tid, json.dumps({'db': str(db), 'session_id': 's'}), int(time.time())))
    assert client.get('/queue').json()['house']['work'][0]['activity'] == 'think'

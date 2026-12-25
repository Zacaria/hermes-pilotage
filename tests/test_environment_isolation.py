"""The suite must never inherit a worker's live Kanban selection."""
import os


def test_kanban_environment_is_cleared():
    assert not [name for name in os.environ if name.startswith('HERMES_KANBAN_')]

from pathlib import Path
import shutil
import subprocess

import pytest


def test_reply_outbox():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    root = Path(__file__).resolve().parents[1]
    subprocess.run(['node', str(root / 'tests/reply_outbox.cjs'), str(root / 'desktop/plugin.js')], check=True)

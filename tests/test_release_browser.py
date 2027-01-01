"""Exercise the milestone (publish to stable) screen with real React in Chromium."""
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest


def test_release_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('PW_MODULE') or os.environ.get('NODE_PATH')):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the rendered check')
    script = Path(__file__).with_name('release_browser.cjs')
    run = subprocess.run(['node', str(script)], capture_output=True, check=False, text=True, timeout=180,
                         env={'RELEASE_TEST_PYTHON': sys.executable, **os.environ})
    assert run.returncode == 0, run.stdout + run.stderr

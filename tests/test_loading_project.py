"""Exercise project loading placeholders with real React in Chromium."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest


def test_loading_project_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH to run the rendered check')
    script = Path(__file__).with_name('loading_project_browser.cjs')
    run = subprocess.run(['node', str(script)], capture_output=True, check=False, text=True, timeout=120)
    assert run.returncode == 0, run.stdout + run.stderr

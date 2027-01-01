"""Exercise the sheet, communications, image and line loading states in Chromium."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest


def test_loading_sheet_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH to run the rendered check')
    run = subprocess.run(['node', str(Path(__file__).with_name('loading_sheet_browser.cjs'))], capture_output=True, check=False, text=True, timeout=180)
    assert run.returncode == 0, run.stdout + run.stderr

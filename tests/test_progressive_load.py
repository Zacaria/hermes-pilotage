"""The page shows each block as soon as its data arrives (rendered in Chromium)."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest


def test_progressive_load():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH (Playwright) to run the rendered check')
    script = Path(__file__).with_name('progressive_load_browser.cjs')
    run = subprocess.run(['node', str(script)], capture_output=True, check=False, text=True, timeout=300)
    assert run.returncode == 0, run.stdout + run.stderr

"""The opened attachment pans by dragging once zoomed."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest


def test_zoom_viewer_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    run = subprocess.run(['node', str(Path(__file__).with_name('zoom_viewer_browser.cjs'))], capture_output=True, check=False, text=True, timeout=300)
    assert run.returncode == 0, run.stdout + run.stderr

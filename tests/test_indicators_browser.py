"""Exercise range and brush interactions in Chromium."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest


@pytest.mark.parametrize('script_name', ['indicators_range_browser.cjs', 'indicators_brush_browser.cjs'])
def test_indicator_interactions(script_name):
    if not shutil.which('node') or not os.environ.get('HARNESS') or not os.environ.get('NODE_PATH'):
        pytest.skip('set HARNESS and NODE_PATH to run the browser check')
    run = subprocess.run(['node', str(Path(__file__).with_name(script_name))], capture_output=True, check=False, text=True, timeout=300)
    assert run.returncode == 0, run.stdout + run.stderr

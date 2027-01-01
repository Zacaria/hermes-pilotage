"""Render the overview palette and status icons in both host themes."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest


def test_rack_palette_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR'):
        pytest.skip('set REACT_ESM_DIR and PW_MODULE to run the rendered check')
    subprocess.run(['node', str(Path(__file__).with_name('rack_palette_browser.cjs'))], check=True, timeout=180)

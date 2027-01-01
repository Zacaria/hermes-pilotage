"""Web dashboard translations and isolated browser rendering."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

def test_translation_tables():
    subprocess.run(['node', str(ROOT / 'tests/web_dashboard_browser.cjs'), '--tables'], check=True)

def test_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('PW_MODULE') or os.environ.get('NODE_PATH')):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(ROOT / 'tests/web_dashboard_browser.cjs')], check=True)

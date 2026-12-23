"""The optional forge view of the queue in a real browser."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest

PKG = Path(__file__).resolve().parent.parent


def test_queue_forge_browser():
    if not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')) or not shutil.which('node'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(PKG / 'tests/queue_forge_browser.cjs')], check=True, timeout=240)


def test_queue_line_browser():
    if not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')) or not shutil.which('node'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(PKG / 'tests/queue_line_browser.cjs')], check=True, timeout=240)


def test_sprites_stay_out_of_the_plugin():
    js = (PKG / 'desktop' / 'plugin.js').read_text()
    assert 'data:image/webp;base64,' not in js and 'data:image/png;base64,' not in js

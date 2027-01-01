import os
import shutil
import subprocess
from pathlib import Path

import pytest


def test_model_search_browser():
    if not shutil.which('node') or not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    root = Path(__file__).resolve().parents[1]
    subprocess.run(['node', str(root / 'tests/model_search_browser.cjs')], check=True)

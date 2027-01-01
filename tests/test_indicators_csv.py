import shutil
import subprocess
from pathlib import Path

import pytest


def test_indicators_csv_builder():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    root = Path(__file__).resolve().parents[1]
    subprocess.run(['node', str(root / 'tests/indicators_csv.cjs'), str(root / 'desktop/plugin.js')], check=True)

import subprocess
from pathlib import Path


def test_card_models_format():
    root = Path(__file__).resolve().parents[1]
    subprocess.run(['node', str(root / 'tests/card_models_format.cjs'), str(root / 'desktop/plugin.js')], check=True)

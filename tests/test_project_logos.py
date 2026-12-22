import subprocess
from pathlib import Path


def test_project_logos():
    root = Path(__file__).resolve().parents[1]
    subprocess.run(['node', str(root / 'tests/project_logos.cjs'), str(root / 'desktop/plugin.js')], check=True)

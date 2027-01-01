"""Run by release.test: publishing needs the README visuals checked for that version (docs/releasing.md)."""
import re
import sys
from pathlib import Path

root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
read = lambda name: (root / name).read_text(encoding='utf-8')
version = re.search(r'^version: (\S+)$', read('plugin.yaml'), re.MULTILINE)[1]
badge = re.search(r'badge/version-([0-9.]+)-', read('README.md'))[1]
checked = read('docs/img/VERSION').strip()
if not version == badge == checked:
    sys.exit(f'README visuals not checked for {version} (docs/img/VERSION: {checked}, README badge: {badge}). '
             'Follow docs/releasing.md, then publish that commit.')

"""The scenes of havesome-factories inside desktop/plugin.js: the pinned version, unchanged."""
import hashlib
import importlib.util
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

PKG = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('embed_factories', PKG / 'scripts/embed_factories.py')
command = importlib.util.module_from_spec(spec)
spec.loader.exec_module(command)
FILES = ('scripts/factories.json', 'desktop/plugin.js', 'plugin.yaml')


def test_the_page_holds_the_pinned_version():
    pin = json.loads((PKG / 'scripts/factories.json').read_text())
    before, module, after = command.split((PKG / 'desktop/plugin.js').read_text(encoding='utf-8'))
    assert hashlib.sha256(module.encode()).hexdigest() == pin['sha256']
    assert module.startswith(f"// havesome-factories {pin['version']},")
    assert 'data:image/' not in before + after  # images arrive with the module, never by hand


def test_the_setting_offers_line_and_every_factory():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    module = command.split((PKG / 'desktop/plugin.js').read_text(encoding='utf-8'))[1]
    out = subprocess.run(['node', '--input-type=module'], input=module + '\nconsole.log(JSON.stringify(HavesomeFactories.factories.map(f => f.name)))',
                         capture_output=True, text=True, check=True).stdout
    choices = re.search(r'choices: \[(.*)\]', (PKG / 'plugin.yaml').read_text()).group(1).split(', ')
    assert choices == ['Line', *json.loads(out)]


@pytest.fixture
def copy(tmp_path, monkeypatch):
    for name in FILES:
        (tmp_path / name).parent.mkdir(exist_ok=True)
        shutil.copy(PKG / name, tmp_path / name)
    release = (b'// havesome-factories 9.0.0, MIT\nvar factories = [\n    { id: "queue", name: "Queue", options: [] },\n'
               b'    { id: "garden", name: "Garden", options: [] }\n  ];\n')
    served = {'havesome-factories.js': release, 'SHA256SUMS': hashlib.sha256(release).hexdigest().encode() + b'  havesome-factories.js\n'}
    asked = []

    def fetch(url):
        asked.append(url)
        return served[url.rsplit('/', 1)[1]]
    monkeypatch.setattr(command, 'fetch', fetch)
    return tmp_path, served, asked


def test_another_version_changes_the_page_the_pin_and_the_setting(copy):
    root, served, asked = copy
    command.embed(root, '9.0.0')
    assert all('/v9.0.0/' in url for url in asked)
    assert command.split((root / 'desktop/plugin.js').read_text())[1].encode() == served['havesome-factories.js']
    assert json.loads((root / 'scripts/factories.json').read_text())['version'] == '9.0.0'
    assert 'choices: [Line, Queue, Garden]\n' in (root / 'plugin.yaml').read_text()


@pytest.mark.parametrize('version', [None, '9.0.0'])
def test_a_file_with_another_fingerprint_changes_nothing(copy, version):
    root, served, _ = copy
    served['havesome-factories.js'] += b'// changed'
    before = [(root / name).read_bytes() for name in FILES]
    with pytest.raises(SystemExit, match='Nothing changed'):
        command.embed(root, version)
    assert [(root / name).read_bytes() for name in FILES] == before


def test_factories_browser():
    if not os.environ.get('REACT_ESM_DIR') or not (os.environ.get('NODE_PATH') or os.environ.get('PW_MODULE')) or not shutil.which('node'):
        pytest.skip('set REACT_ESM_DIR and NODE_PATH or PW_MODULE to run the browser check')
    subprocess.run(['node', str(PKG / 'tests/factories_browser.cjs')], check=True, timeout=240)

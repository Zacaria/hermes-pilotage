"""Put the pinned version of havesome-factories (the Queue, Forge and Workshop scenes) into desktop/plugin.js.

    python scripts/embed_factories.py            the version and fingerprint of scripts/factories.json
    python scripts/embed_factories.py 0.3.0      another version: checks it, then changes the pin

Nothing is written unless the downloaded file has the expected fingerprint. Commit the result: users download nothing.
"""
import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
RELEASES = 'https://github.com/Zacaria/havesome-factories/releases/download'
START = '// >>> havesome-factories (scripts/embed_factories.py): do not edit by hand\n'
END = '// <<< havesome-factories\n'


def fetch(url):
    with urlopen(url, timeout=60) as reply:
        return reply.read()


def split(plugin):
    """The page before the module, the module, the page after it."""
    before, rest = plugin.split(START)
    module, after = rest.split(END)
    return before, module, after


def names(module):
    listed = re.search(r'var factories = \[(.*?)\n  \];', module, re.S).group(1)
    return re.findall(r'\bname: "([^"]+)"', listed)


def embed(root, version=None):
    pin_path, plugin_path, manifest_path = root / 'scripts/factories.json', root / 'desktop/plugin.js', root / 'plugin.yaml'
    pin = json.loads(pin_path.read_text(encoding='utf-8'))
    if version:
        sums = fetch(f'{RELEASES}/v{version}/SHA256SUMS').decode()
        pin = {'version': version, 'sha256': re.search(r'^([0-9a-f]{64})  havesome-factories\.js$', sums, re.M).group(1)}
    data = fetch(f"{RELEASES}/v{pin['version']}/havesome-factories.js")
    found = hashlib.sha256(data).hexdigest()
    if found != pin['sha256']:
        raise SystemExit(f"havesome-factories {pin['version']}: fingerprint {found}, expected {pin['sha256']}. Nothing changed.")
    module = data.decode()
    before, _, after = split(plugin_path.read_text(encoding='utf-8'))
    choices = ', '.join(['Line', *names(module)])
    manifest, changed = re.subn(r'(\n  queue_view:\n(?:    .*\n)*?    choices: )\[.*\]', rf'\g<1>[{choices}]', manifest_path.read_text(encoding='utf-8'))
    assert changed == 1, 'plugin.yaml: queue_view.choices not found'
    plugin_path.write_text(before + START + module + END + after, encoding='utf-8')
    manifest_path.write_text(manifest, encoding='utf-8')
    pin_path.write_text(json.dumps(pin, indent=2) + '\n', encoding='utf-8')
    print(f"havesome-factories {pin['version']} is in desktop/plugin.js. Queue view: {choices}.")


if __name__ == '__main__':
    embed(ROOT, *sys.argv[1:2])

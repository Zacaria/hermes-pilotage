"""The Pilotage package installs through `hermes plugins install` (docs/pilotage.md)."""

import json
import re
from pathlib import Path

PKG = Path(__file__).resolve().parent.parent


def test_package_has_both_halves_and_one_version():
    yaml = (PKG / "plugin.yaml").read_text()
    assert re.search(r"^name: pilotage$", yaml, re.M)
    version = re.search(r"^version: (\S+)$", yaml, re.M).group(1)
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert f"const VERSION = '{version}';" in js
    assert (PKG / "dashboard" / "plugin_api.py").is_file()
    # The API reports the manifest version: the page compares it with its own (« Version x disponible »).
    assert json.loads((PKG / "dashboard" / "manifest.json").read_text())["version"] == version


def test_package_loads_as_an_agent_plugin_without_effect():
    # The agent plugin loader imports <plugin>/__init__.py and calls register(ctx): Pilotage adds nothing.
    namespace = {}
    exec((PKG / "__init__.py").read_text(), namespace)
    assert namespace["register"](object()) is None


def test_page_uses_the_host_theme_only():
    # Colours and fonts come from the Hermes client theme (light and dark): no literal colour,
    # no bundled typeface, no third-party font request.
    js = (PKG / "desktop" / "plugin.js").read_text()
    page = js.split("// Pilotage, ", 1)[1]
    assert "fonts.googleapis" not in page
    assert not re.search(r"Fraunces|JetBrains Mono", page)
    css = page.split("const CSS", 1)[1]
    assert not re.findall(r"#[0-9a-fA-F]{3,8}\b", css)
    assert "var(--ui-text-primary" in css


def test_page_radii_follow_the_host():
    js = (PKG / "desktop" / "plugin.js").read_text()
    css = json.loads(re.search(r'const CSS = ("(?:[^"\\]|\\.)*");', js).group(1))
    radii = re.findall(r'(?<![\w-])border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;}]+)', css)
    assert radii
    for value in radii:
        remainder = re.sub(r'var\(--r-[\w-]+\)|calc|inherit|0|[\s()+*/.-]', '', value)
        assert not remainder, value
    for name in ('chip', 'control', 'card', 'floating', 'round'):
        assert re.search(rf'--r-{name}:\s*var\(--portal-radius-', css)


def test_page_icons_use_available_host_mappings():
    import pytest
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert 'sdk.icons' in js and 'sdk.PixelIcon' in js
    host = Path.home() / '.hermes/hermes-agent/apps/desktop/src/lib'
    icons, registry = host / 'icons.ts', host / 'pixel-icon-registry.ts'
    if not icons.is_file() or not registry.is_file():
        pytest.skip('Hermes desktop icon sources unavailable')
    for mapping, file in (('HOST', icons), ('PIXEL', registry)):
        block = re.search(rf'const {mapping} = \{{(.*?)\}};', js, re.S).group(1)
        values = re.findall(r":\s*'([^']+)'", block)
        assert values
        source = file.read_text()
        for value in values:
            pattern = rf'export const {re.escape(value)}\b' if mapping == 'HOST' else rf"(?:'|\")?{re.escape(value)}(?:'|\")?\s*:"
            assert re.search(pattern, source), (mapping, value)


def test_icon_rendering_and_live_shell_switch():
    import shutil
    import subprocess
    import pytest
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    script = r"""
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[1], 'utf8');
const fragment = src.slice(src.indexOf('  const HOST ='), src.indexOf('  const linkIcon ='));
let state, effect, observer, disconnected = false;
const root = {dataset:{}};
const sdk = {icons:{RefreshCw:'host-refresh'}, PixelIcon:'pixel'};
const ctx = {sdk, document:{documentElement:root}, ICONS:{minus:'path-minus', linkedin:'brand', out:'out'},
  h:(type, props) => ({type, props}),
  useState:init => [state === undefined ? (state = init()) : state, v => {state = v}],
  useEffect:fn => {if (!effect) effect = fn},
  MutationObserver:class {constructor(cb){this.cb=cb; observer=this} observe(target, opts){assert.equal(target,root); assert.deepEqual(Array.from(opts.attributeFilter), ['data-shell'])} disconnect(){disconnected=true}}};
vm.runInNewContext(fragment + '\nthis.render=Ico;', ctx);
assert.equal(ctx.render({name:'minus'}).type, 'svg');
const cleanup = effect();
root.dataset.shell='portal'; observer.cb();
assert.equal(ctx.render({name:'minus'}).type, 'pixel');
assert.equal(ctx.render({name:'minus'}).props.name, 'minus');
assert.equal(ctx.render({name:'refresh-cw'}).type, 'host-refresh');
assert.equal(ctx.render({name:'linkedin'}).props.dangerouslySetInnerHTML.__html, 'brand');
delete sdk.PixelIcon; assert.equal(ctx.render({name:'minus'}).type, 'svg');
cleanup(); assert(disconnected);
"""
    subprocess.run(['node', '-e', script, str(PKG / 'desktop' / 'plugin.js')], check=True)


def test_counted_words_agree_with_their_number():
    # « 1 attempt out of 3 », not « 1 attempts »: the noun follows the number it counts,
    # and no counted string hedges with « (s) ».
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert "t('metricRetries' + plural(m.reprises)" in js
    assert "t('metricWaitingSub' + plural(m.attentes)" in js
    for lang in ("en", "fr"):
        block = js.split(f"\n    {lang}: {{", 1)[1].split("\n    }", 1)[0]
        keys = dict(re.findall(r"(\w+):[\"']((?:[^\"'\\]|\\.)*)[\"']", block))
        for key, text in keys.items():
            if key.endswith(("One", "Other")):
                assert "(s)" not in text, (lang, key)
        assert len(keys) > 100, lang

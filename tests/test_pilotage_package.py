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

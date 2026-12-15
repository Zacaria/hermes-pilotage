"""The Pilotage package installs through `hermes plugins install` (docs/pilotage.md)."""

import re
from pathlib import Path

PKG = Path(__file__).resolve().parent.parent / "plugins" / "pilotage"


def test_package_has_both_halves_and_one_version():
    yaml = (PKG / "plugin.yaml").read_text()
    assert re.search(r"^name: pilotage$", yaml, re.M)
    version = re.search(r"^version: (\S+)$", yaml, re.M).group(1)
    js = (PKG / "desktop" / "plugin.js").read_text()
    assert f"const VERSION = '{version}';" in js
    assert (PKG / "dashboard" / "plugin_api.py").is_file()
    assert (PKG / "dashboard" / "manifest.json").is_file()

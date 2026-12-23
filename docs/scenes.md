# Queue, Forge and Workshop: change their version

For contributors. These three views come from [`havesome-factories`](https://github.com/Zacaria/havesome-factories). Its file sits in `desktop/plugin.js` between two `havesome-factories` marker comments; `scripts/factories.json` holds its version and fingerprint. Line is Pilotage's own view.

1. Run `python scripts/embed_factories.py <version>`. It checks the fingerprint, then updates the block, the pin and the choices in `plugin.yaml`.
2. Read that version's release notes and the « Contract » section of its README. If the contract changed, adapt `Scene` in `desktop/plugin.js`.
3. Run the tests, look at each view at 1280 and 390 px, bump Pilotage's version and commit the result.

- Never edit the block by hand: `tests/test_factories.py` compares it with the pin. Fix a scene in its own repository.
- Never add a `package.json` at the root: Hermes would offer every user a Node installation.
- A test that slices `desktop/plugin.js` by text starts after `// <<< havesome-factories`: the module has its own `Queue` function.

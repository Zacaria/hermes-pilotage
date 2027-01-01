# Contributing

Issues, documentation and code changes are welcome. For a bug, include steps to reproduce it; for a larger change, open an issue first to discuss the approach. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Set up and test

Install [Hermes Agent](https://hermes-agent.nousresearch.com/docs) 1.1.0 or later, then check out this repository. Run tests from the repository root with the Hermes runtime's Python and pytest installed in that environment. For a standard Hermes installation on Linux or macOS:

```sh
~/.hermes/hermes-agent/venv/bin/python -m pytest tests
```

If your Hermes installation is elsewhere, use its Python instead. The tests look for the Hermes source at `~/.hermes/hermes-agent`; set `HERMES_AGENT_DIR` if it is elsewhere.

### Browser tests

The rendered checks drive Chromium through Playwright and load real React. They are skipped, with the reason shown by `pytest -rs`, unless all of these are set:

- Node.js on `PATH` (the browser scripts are `.cjs`/`.mjs` files run with `node`).
- `REACT_ESM_DIR`: a folder holding `react.js` and `react-dom.js` as ES modules (`react-dom.js` is the `react-dom/client` entry; a `jsx-runtime.js` and `theme.js` in the same folder are used when present). If your Hermes install does not ship such a folder, make one from npm with esbuild, using matching React and React DOM versions:

  ```sh
  mkdir -p /tmp/pilotage-browser-deps/react-esm
  cd /tmp/pilotage-browser-deps
  npm init -y >/dev/null
  npm install react react-dom playwright esbuild
  node -p "\`import React from 'react'; export default React; export const {\${Object.keys(require('react'))}} = React; export {createRoot} from 'react-dom/client';\`" > entry.js
  npx esbuild entry.js --bundle --format=esm --outfile=react-esm/react.js
  echo "export {createRoot} from './react.js';" > react-esm/react-dom.js
  ```

  React names its exports at run time, so the entry lists them; the second file reuses the first so both share one React copy.
- Playwright for Node: either `PW_MODULE` set to the Playwright module (for example `/tmp/pilotage-browser-deps/node_modules/playwright`), or `NODE_PATH` set to a `node_modules` folder that contains `playwright` (for example `/tmp/pilotage-browser-deps/node_modules`). Some scripts also load `esbuild` through `NODE_PATH`, so the folder above covers both.
- `CHROMIUM`: the Chromium executable to launch. It defaults to `/usr/bin/chromium`; set it when your browser lives elsewhere. Playwright's own downloaded Chromium works too (`npx playwright install chromium` prints where it put it).

A few checks need more, and say so in their skip reason: the indicator checks need `HARNESS` set to the folder holding their harness page, and the feedback/request picker scripts bundle with esbuild from an installed React tree (`REACT_DIR` / `REACT_ROOT` plus `esbuild` on `NODE_PATH`). Screenshot folders (`SHOTS`, `RELEASE_SCREENSHOT_DIR`) are optional and only save pictures.

One complete run, with the dependencies prepared as above:

```sh
REACT_ESM_DIR=/tmp/pilotage-browser-deps/react-esm \
NODE_PATH=/tmp/pilotage-browser-deps/node_modules \
CHROMIUM=/usr/bin/chromium \
~/.hermes/hermes-agent/venv/bin/python -m pytest -rs tests
```

With those set, the browser tests run instead of skipping; `-rs` lists any that still skip and why.

Every pull request runs the whole suite, browser tests included, on GitHub (`.github/workflows/tests.yml`).

Tests use temporary Hermes homes and clear inherited `HERMES_KANBAN_*` variables. Never run experiments against real boards: when creating or changing Kanban tests, use a temporary home and clear all inherited `HERMES_KANBAN_*` variables before accessing a database. Do not rely on `HERMES_HOME` alone to isolate a board.

## Submit a change

Write commit messages and pull request titles in English using [Conventional Commits](https://www.conventionalcommits.org/): `type(scope)!: description`. The scope and `!` (for breaking changes) are optional. Use a non-empty description. For example:

- `feat: add a dashboard`
- `fix(api): handle errors`

### Checks on every pull request and on `main`

CI checks the pull request title, every commit message, the workflows and the code (`.github/workflows/lint.yml`). Run the same checks from the repository root, with [uv](https://docs.astral.sh/uv/) and Node.js:

```sh
uvx ruff@0.17.8 check .
npx --yes @biomejs/biome@2.6.12 lint .
npx --yes @biomejs/biome@2.6.12 lint --error-on-warnings --skip=lint/complexity/useOptionalChain .
uvx --from actionlint-py==1.7.12.25 actionlint
```

Warnings fail. One exception for now: `useOptionalChain` in `desktop/plugin.js`, where a few fixes would conflict with open pull requests. `biome.json` also turns off two rules where they are false positives: `useDomNodeTextContent` in `tests/` (they assert the rendered text) and `noDescendingSpecificity` in `dashboard/dist/style.css` (the selectors target different components). Formatting is not checked yet.

Optional: with [lefthook](https://lefthook.dev) installed, `lefthook install` runs these checks when you commit and push.

### Steps


1. Keep changes generic: owner-specific behavior belongs in configuration or outside the plugin, not in defaults, fixtures or documentation. Use fictional data and do not include credentials or private board content.
2. Add or update tests for behavior changes and run the suite. Describe any skipped checks in the pull request.
3. Open a pull request describing the change, why it is needed and how you tested it. Include screenshots for visible changes when useful.

For vulnerabilities, do not open a public issue or pull request with sensitive details. Follow [SECURITY.md](SECURITY.md) for private reporting.

## Releases

Update the version in `plugin.yaml`, `dashboard/manifest.json`, `desktop/plugin.js` and `tests/test_pilotage_package.py`. Set `VERSION` to the new version without `v`, then update `CHANGELOG.md` from the repository root:

```sh
VERSION=3.0.0 # replace with the new version
printf '{"version":"%s"}\n' "$VERSION" > "${TMPDIR:-/tmp}/pilotage-version.json"
npx --yes --package conventional-changelog@8.1.3 --package conventional-changelog-conventionalcommits@10.4.3 \
  conventional-changelog -p conventionalcommits -c "${TMPDIR:-/tmp}/pilotage-version.json"
```

Move `# Changelog` back to the first line and remove generated repository-owner URLs, keeping the commit hashes. Review the changelog for sensitive information, merge the changes, then publish with `gh release create "v$VERSION" --generate-notes`.

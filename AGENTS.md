# AGENTS.md — Pilotage

Pilotage is a public, generic Hermes dashboard plugin. Anyone installs it on a fresh Hermes and uses it.

## Rule: the plugin stays generic

Nothing specific to one owner goes into the plugin: no agent names, agents bus, board names, repositories, machines, hostnames, people or product names in the code, the defaults, the docs or the tests.

- Owner-specific behaviour is a setting in `pilotage.yaml`, off by default, with a neutral default (`null`, `default`, `user`).
- An automation that only makes sense for one owner (one GitHub account, one agents bus, one machine) lives outside the plugin, in that owner's own repository, and reads its own section of `pilotage.yaml`. Unknown sections are ignored silently by `dashboard/pilotage_config.py`, so they can share the file.
- Test fixtures use neutral names (`alex`, `robin`, `Example/drive`, `example.com`).
- `tests/test_portable_install.py` copies the shipped package into an empty `HERMES_HOME` with another owner and checks that no forbidden name appears in the files or the API output. Keep that test green; add a word to its digest list rather than to plain text.
- Exceptions: `LICENSE`, `plugin.yaml` `author` / `homepage`, and the README install and contributors lines.

## Rule: no restart, and one profile at a time

- The plugin never restarts Hermes or the machine: boards do not show live conversations. It notifies; the owner restarts. A package test forbids the commands.
- Sessions, events, indicators and drafts belong to the active profile. Take paths from `pilotage_config.data_dir` / `database` and stores from `pilotage_indicators.session_stores`; only `share_profiles: true` in the root's file widens them.
- A request that carries a credential goes through `pilotage_urls.authenticated_open`, which refuses redirects.

## Conventions

- **Project objective:** the project page reads the `## Objective` (or `## Objectif`) section of the project's main folder `README.md`: an optional vision paragraph, then the first paragraph or list item containing a digit as the measurable target. Without it the page shows « Objective to be defined ». Document any change to this parsing in the README.
- **Addresses:** the hash query uses English keys (`project`, `view`, `card`, `history`, `checkpoint`); the French keys (`projet`, `vue`, `carte`, `historique`, `point`) keep working because old links exist.
- **API fields:** new fields get English names. When renaming one, keep the old name as an alias (`/metrics`: `without_owner` and `sans_toi`).
- **Version:** one version, pinned in `plugin.yaml`, `dashboard/manifest.json`, `VERSION` in `desktop/plugin.js` and `tests/test_pilotage_package.py`. Bump all four together.

## Checks

```bash
python -m pytest tests
```

Use the Hermes runtime's Python (it provides `hermes_cli`). Tests use throwaway Kanban databases under a temporary `HERMES_HOME`; never point them at real boards.

## Lessons

- Take Hermes dependencies from `hermes_sdk` services or bind them in `dashboard/plugin_api.py`; never import them elsewhere.
- When adding an automation for your own setup, put it in your own repository and read your own `pilotage.yaml` section; the plugin only ships what works for everyone.
- When a test needs a Kanban, set `HERMES_HOME` to a temp dir and clear `HERMES_KANBAN_DB` / `HERMES_KANBAN_HOME` / `HERMES_KANBAN_BOARD` (see `tests/test_pilotage_api.py`); the env alone otherwise reaches the live boards.
- Take state-file locks through `dashboard/pilotage_lock.py` in both the API and Buffer sync. It uses `fcntl` on POSIX and `msvcrt` on Windows. Keep all three platforms in `plugin.yaml` working (Linux, macOS and Windows).
- The dashboard backend (`plugin_api.py`) is loaded by the gateway: a change goes live at the next gateway restart, while `desktop/plugin.js` only needs the client to reload.

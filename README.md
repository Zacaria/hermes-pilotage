<div align="center">

<img src="docs/img/hero.png" alt="Pilotage: the Hermes Kanban control page, with a card sheet open" width="100%">

# Pilotage

**Your agents work. You answer.**
A control page for the [Hermes Agent](https://hermes-agent.nousresearch.com/docs) Kanban: what waits on you, what is moving, what shipped. It reads your boards and native projects and keeps no tracker of its own.

![version](https://img.shields.io/badge/version-3.32.0-a6a6ff?labelColor=121212)
![Hermes](https://img.shields.io/badge/Hermes-%E2%89%A51.0.4-a6a6ff?labelColor=121212)
![platforms](https://img.shields.io/badge/Linux%20%C2%B7%20macOS-a6a6ff?labelColor=121212)
![licence](https://img.shields.io/badge/licence-MIT-a6a6ff?labelColor=121212)

[Install](#install) · [Features](#features) · [All features](docs/features.md) · [Configuration](docs/configuration.md) · [Privacy](#what-pilotage-reads-writes-and-calls)

</div>

## Install

```sh
hermes plugins install Zacaria/hermes-pilotage
```

Open the Hermes dashboard or desktop app: Pilotage appears as its own tab. Updates show up in `hermes plugins check-updates` and install with `hermes plugins update pilotage`. Pilotage runs on Linux and macOS (it locks its files with `fcntl`, which Windows lacks). With no settings it shows every board of your install in English, with all optional modules off.

## Features

<img src="docs/img/demo.gif" alt="Answering a blocked card, the next question sliding in, then quick search opening a project" width="100%">

### Answer your agents one question at a time

Blocked cards that need you come one at a time, with reply, park and abandon. An empty reply reads « OK ». Every reply has five seconds to undo, then shows sending, sent or not sent while the rest of the page stays usable. Text and images return on undo or failure; text drafts survive a reload.

### Every project on one page

The objective from the project's README, its figures against the previous week, its threads and cards, and **New card** to file a request on the right board.

<img src="docs/img/feature-project.png" alt="Project page with objective, links, the waiting question and its figures" width="100%">

### See how much runs without you

Deliveries made without you, requests handled without a question, agents at work at the same time, tokens and cost per card, each against the previous period and your own goals. The trend charts use up to two columns when the available panel width permits, and one on narrower screens.

<img src="docs/img/feature-indicators.png" alt="Indicators page: cards delivered, delivered without you, tokens and cost per card, by project" width="100%">

### Open any card without leaving the page

The latest update and reply field come first, followed by comments newest first and a folded editable description; status, model and attachments stay alongside.

<img src="docs/img/feature-sheet.png" alt="Card sheet with latest update and reply, newest comments, then folded description" width="100%">

### Find anything in two keystrokes

Ctrl+Alt+K (⌥⌘K on macOS) finds a project or a card of any board by title or number. It reads titles and numbers only, never card text.

<img src="docs/img/feature-search.png" alt="Quick search listing a project and its cards" width="100%">

### Follows Hermes, light or dark

Pilotage takes the Hermes app's theme, corners and icons, and meets AA contrast in both themes.

<img src="docs/img/feature-themes.png" alt="The overview in dark and light themes" width="100%">

<sub>All visuals use a fictional install (Recipe Box, Trail Log, Newsletter), not real boards.</sub>

Also on the page: the Forge, your queue as an animated factory in a cave (cards at work at their benches, those waiting on you on the ledge, delivered ones leaping out) with the number of desks adjustable from 1 to 64, pace figures with 14-day trends, what changed since your last visit, history by day, and optional modules (request form, product board, Buffer planner). In the desktop request form, open the project picker, type a project name, use the arrow keys to navigate, and press Enter to select; Escape closes the list. See [all features](docs/features.md).

Queue reasons are a read-only snapshot, not a launch forecast. The dispatcher checks `max_spawn` against running workers on each board, `max_in_progress` across boards, then memory pressure (critical stops launches; elevated allows at most one per board per pass). The profile cap is per board. A recent PR link in a card comment holds a ready card for up to 24 hours unless a later handoff releases it; the link is not checked for current PR state. If capacity or pressure cannot be determined, Pilotage does not invent a limit or a start time.

## Settings

Settings live in `~/.hermes/pilotage.yaml` (or the path in `PILOTAGE_CONFIG`). Every key is optional; copy [`pilotage.example.yaml`](pilotage.example.yaml) and keep what you change:

```yaml
language: fr                 # en (default) or fr
timezone: Europe/Paris
owner:
  name: alex                 # your name in card comments
```

Project objectives, the request form, the product board and Communications are described in [Configuration](docs/configuration.md).

## What Pilotage reads, writes and calls

- **Reads**: every Kanban board and the native project list of your Hermes install, each assignee profile's `config.yaml` (its worker limit), each project folder's `README.md` and `origin` remote (through `git`), and its own settings file `pilotage.yaml`. For [card models](docs/features.md#models-used-on-cards) and [indicators](docs/features.md#indicators), it also reads each profile's Hermes session store read-only: model usage, times, token counts and your messages, classified in memory as new request, follow-up or correction. Optional router receipts are read for observed models. For the queue it reads the name of each running worker's last tool, never its content.
- **Writes when you click**: Reply, Park, Abandon, Resume, Reassign, New card and the optional request form change the Kanban. Set aside / Take back a project and choosing or removing a project's image write to the Hermes projects database, not the Kanban. The number of desks writes `kanban.max_in_progress` (and `kanban.max_spawn` if set) in Hermes's `config.yaml`. Nothing runs on its own.
- **Its own data**: the Communications queue, set-aside drafts and logs go in the plugin's data folder, with the indicators' results and, through three hooks, the date, kind, rule and choice of each question or approval an agent asks you (never the question, the command or your answer). The « last visit » time stays in the page's local storage. The page opens at once on the last figures kept in this browser's local storage for up to seven days, then refreshes them; each block appears as soon as its own data arrives.
- **Network, only for the modules you turn on**: the Cloudflare API (Web Analytics, D1 feedback) with the token you name in `token_env`, your Gatus instance, and each product site's home and legal pages (security headers). Only `http`/`https` addresses without a login part are fetched or shown as links; a product's site, its legal pages (paths on the site, like `/legal`) and every redirect must reach a public address, while Gatus may sit on your local network. Buffer is reached through the Buffer MCP server you set up in Hermes, to reorder, edit and validate the posts you act on (never to publish or delete one), and post adaptation calls the model alias you choose through Hermes.
- **Background process**: while the page is open, the indicators are recalculated at most every ten minutes in one low-priority process. With Communications on, a sync click starts `buffer_sync.py` once in the background; the cron job above runs it every 15 minutes if you create it.
- No telemetry, no tracking, no shell commands besides `git`.

## Development

```sh
python -m pytest tests
```

The tests use throwaway Kanban databases and never touch your boards. `desktop/plugin.js` is the page; `dashboard/plugin_api.py` is its read and write API, mounted under `/api/plugins/pilotage`.

## License

[MIT](LICENSE)

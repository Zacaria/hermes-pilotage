<div align="center">

<img src="docs/img/hero.png" alt="Pilotage: the Hermes Kanban control page, with a card sheet open" width="100%">

# Pilotage

**Your agents work. You answer.**
A control page for the [Hermes Agent](https://hermes-agent.nousresearch.com/docs) Kanban: what waits on you, what is moving, what shipped. It reads your boards and native projects and keeps no tracker of its own.

![version](https://img.shields.io/badge/version-3.81.5-a6a6ff?labelColor=121212)
![Hermes](https://img.shields.io/badge/Hermes-%E2%89%A51.1.0-a6a6ff?labelColor=121212)
![platforms](https://img.shields.io/badge/Linux%20%C2%B7%20macOS%20%C2%B7%20Windows-a6a6ff?labelColor=121212)
![licence](https://img.shields.io/badge/licence-MIT-a6a6ff?labelColor=121212)

[Install](#install) · [Features](#features) · [All features](docs/features.md) · [Configuration](docs/configuration.md) · [Privacy](#what-pilotage-reads-writes-and-calls)

</div>

## Install

```sh
hermes plugins install Zacaria/hermes-pilotage
```

Open the Hermes dashboard or desktop app: Pilotage appears as its own tab (the first time, turn it on in Hermes Market → Installed if its switch is off). Updates show up in `hermes plugins check-updates` and install with `hermes plugins update pilotage`. Pilotage requires Hermes 1.1.0 or later for its Python plugin SDK and runs on Linux, macOS and Windows. On Windows, automatic desk counts are not offered because they need Linux. With no settings it shows every board of your install in English, with all optional modules off; sessions, questions and drafts stay those of the profile you are in.

## Features

<img src="docs/img/demo.gif" alt="Answering a blocked card, the next question sliding in, then quick search opening a project" width="100%">

### Answer your agents one question at a time

Blocked cards that need you come one at a time, with reply, park and abandon. Cards where an agent is stuck (`capability`, `dependency` or `transient`) appear with their reason under « Other blocked » in the queue and among the project's other cards; cards of set-aside projects also go to « Other blocked ». An empty reply reads « OK ». Every reply has five seconds to undo, then shows sending, sent or not sent while the rest of the page stays usable. Text and images return on undo or failure; text drafts survive a reload.

### Every project on one page

The objective from the project's README, its figures against the previous week, its threads and cards, and **New card** to file a request on the right board.

<img src="docs/img/feature-project.png" alt="Project page with objective, stage, links, the waiting question and its figures" width="100%">

### Publish a milestone to your testers

The page first shows local Git information while it refreshes remote state in the background. Until one remote refresh succeeds, Publish is disabled; later cached information can be stale and is refreshed on subsequent reads at most once every 10 seconds. Publication still performs its own guarded remote checks; the cache does not authorize or perform a publication.

Switch a project to **With testers** and its `stable` branch only moves when you publish from its page. **Prepare a milestone** asks an agent for a changelog written for testers, in French, English or German as set for that project, and a list of things to try; choose the draft or an eligible existing version tag, review its notes, then publish, or send a remark back. Publishing runs the project's own tests again, tags the version and moves `stable`; one click goes back to the previous version. For a site, publishing also [deploys and verifies the selected version](docs/features.md#sites), and going back redeploys the previous one. See [the whole flow](docs/features.md#milestones).

While a draft is being written, the page explains that it will appear when ready, offers to copy the agent’s card number, and allows cancellation. A ready draft shows how to review or return it; a failed publication offers retry or a remark after the error details.

<img src="docs/img/feature-milestone.png" alt="A milestone ready to publish: version 1.4.0 after live 1.3.0 on the version history, an editable changelog, things to try, Publish and Not yet" width="100%">

### See how much runs without you

Deliveries made without you, requests handled without a question, agents at work at the same time, tokens and cost per card, each against the previous period and your own goals. The trend charts use up to two columns when the available panel width permits, and one on narrower screens.

<img src="docs/img/feature-indicators.png" alt="Indicators page: cards delivered, delivered without you, tokens and cost per card, by project" width="100%">

### Open any card without leaving the page

The description, the latest update with its reply field, then comments newest first; the status is at the top of the side column, or below the title on a phone, with model and attachments alongside. The planned-model menu searches model and provider names as you type; the profile default remains available. Fenced code blocks in card text keep their whitespace and have a copy button; long lines scroll horizontally.

<img src="docs/img/feature-sheet.png" alt="Card sheet: description, latest update with the reply field, comments" width="100%">

### Find anything in two keystrokes

Ctrl+Alt+K (⌥⌘K on macOS) finds a project or a card of any board by title or number. It reads titles and numbers only, never card text.

<img src="docs/img/feature-search.png" alt="Quick search listing a project and its cards" width="100%">

### Watch the queue at work

One desk per agent Hermes may run at once. Set the number of desks on the block itself, let it follow the load of the machine, or block it: running cards finish and nothing new starts until you resume. Pilotage never restarts Hermes or the machine; it can [tell you when no card runs any more](docs/configuration.md#notice-when-no-card-runs). Choose, then **Apply**; an undo follows.

Six views, chosen in the Hermes app under Settings → Plugins → pilotage → **Queue view**. **Line**, the default, is a plain rail: the cards scheduled, ready, at work and waiting on you, each by its project's logo; at work, a pictogram, the model, dots for how hard it thinks and a bar that fills with the turns. Enlarged, it lists the cards at work with their titles. **Queue** is a house seen from above: cards at work sit at their desk, ready ones wait their turn, blocked ones stay in the waiting room and delivered ones leave. **Forge** is a night roof where each card is a hero in its project's colour; the hero depends on the model, and its aura grows with the turns. A violet halo shows how hard it thinks, there and in the Workshop. **Trattoria** and **Bistrot** are Italian and French kitchens with a cook per model, a dish that grows with the turns and a hat for thinking. **Workshop** gives each card a robot shaped by its model, with its project's logo on the chest and a pile of screens that grows with the turns.

<img src="docs/img/feature-queue.png" alt="Two queue views: Queue, a house with cards at work, waiting and blocked, and Workshop, robots of five shapes with one to three screens" width="100%">

### See each agent's cards from your chats

In the Hermes app, the chat sidebar says under each agent's name how many of its cards are at work and how many wait on you. Open the line to list them; select a card to open it in Pilotage.

### Follows Hermes, light or dark

Pilotage takes the Hermes app's theme, corners and icons, and meets AA contrast in both themes.

<img src="docs/img/feature-themes.png" alt="The overview in dark and light themes" width="100%">

<sub>All visuals use a fictional install (Recipe Box, Trail Log, Newsletter), not real boards.</sub>

Also on the page: pace figures with 14-day trends, what changed since your last visit, history by day, and optional modules (request form with images and voice notes, which other plugins' pages can also show; product board; Buffer planner). In the desktop request form, open the project picker, type a project name, use the arrow keys to navigate, and press Enter to select; Escape closes the list. See [all features](docs/features.md).

Queue reasons are a read-only snapshot, not a launch forecast. The dispatcher checks `max_spawn` against running workers on each board, `max_in_progress` across boards, then memory pressure (critical stops launches; elevated allows at most one per board per pass). The profile cap is per board. A recent PR link in a card comment holds a ready card for up to 24 hours unless a later handoff releases it; the link is not checked for current PR state. If capacity or pressure cannot be determined, Pilotage does not invent a limit or a start time.

## Settings

Settings live in `~/.hermes/pilotage.yaml` (or the path in `PILOTAGE_CONFIG`). Every key is optional; copy [`pilotage.example.yaml`](pilotage.example.yaml) and keep what you change:

```yaml
language: fr                 # en (default), fr or de
timezone: Europe/Paris
owner:
  name: alex                 # your name in card comments
```

Project objectives, the request form, the product board and Communications are described in [Configuration](docs/configuration.md).

## What Pilotage reads, writes and calls

What can leave your machine, all off by default:

- **A model rewrites posts.** With `communications.adapt: true`, adding a channel to a post sends its text to a model through Hermes, which may be online. The result is saved as a draft.
- **Posts get scheduled.** With Communications on, Pilotage changes the text and dates of your scheduled Buffer posts, and swapping dates can schedule a draft you validated. Buffer then publishes scheduled posts by itself at their date.
- **Voice notes may be transcribed online.** With the request form on, the recording goes to the speech-to-text set under `stt:` in Hermes, which may be an online service. If you set your own `requests.transcribe_command` and it fails, the recording goes to `stt:` too. To stay on the machine, set `stt.provider: local`.

In detail:

- **Reads**: every Kanban board and the non-archived native projects attached to the active profile (or to any installed profile with [`share_profiles: true`](docs/configuration.md#profiles-private-by-default-shared-on-request)), each assignee profile's `config.yaml` (its model and reasoning effort), each project folder's `README.md`, `pilotage.json` and `origin` remote (through `git`), and its own settings file `pilotage.yaml`. For [card models](docs/features.md#models-used-on-cards) and [indicators](docs/features.md#indicators), it also reads the active profile's Hermes session store read-only (every profile's with [`share_profiles: true`](docs/configuration.md#profiles-private-by-default-shared-on-request)): model usage, times, token counts and your messages, read to tell a new request from a follow-up or a correction. It keeps that class and the times, never the text. Optional router receipts are read for observed models. For the queue it looks at the last tool call of each running worker and keeps only the tool's name. The card sheet reads the card through Hermes's own Kanban API, with its comments and attachments. The project page lists the project's recent sessions through Hermes.
- **Writes when you click**: Reply, Park, Abandon, Resume, Reassign, New card, the actions of the card sheet (move, edit, comment, attach a file, archive), the optional request form and the product board's cards change the Kanban. Set aside / Take back a project and choosing or removing a project's image are kept in the plugin's data folder, not in the Kanban. The desks setting writes `kanban.max_in_progress` and `kanban.max_spawn` in Hermes's `config.yaml`. Off by default, [two options](docs/configuration.md#desks-automatic-number-and-notice) go further: Auto writes them every minute from the load of the machine, and with `queue.idle_card` one card is filed for you, then archived, while the desks are blocked and no card runs. **New thread** opens a Hermes session in the project's folder. With Communications on, reordering, editing, validating and channel changes are queued, then applied to your Buffer posts.
- **Milestones**, only for projects you switched to With testers: opening such a project's page runs `git fetch`, `ls-remote` and `remote set-head` against the project's `origin`. Publishing clones the project's folder into a temporary one, runs the project's own `release.test` command from `pilotage.json` there through the shell, with your user's rights (`HERMES_*`, `PILOTAGE_*` and variables named like keys, tokens, secrets or passwords removed, a temporary `HERMES_HOME`), creates and pushes the tag `v<version>`, runs `gh release view`, `create` or `edit` when `origin` is on GitHub, and pushes `stable` without ever forcing it. Going back pushes one new commit on `stable` with the previous files. A [named deliverable](docs/configuration.md#independent-deliverables) uses the tag `pilotage/<name>/v<version>` and the branch `pilotage/<name>/stable` instead. For a [site](docs/features.md#sites), it also runs the project's own `release.site` deploy and preview commands the same way, adding the values of the `env_file` you name (never shown or stored), and reads the site's home page and `/version.txt`, on your local network too. Prepare and « Not yet » file a card for your agent (`requests.assignee`, else in triage) on the project's board; Cancel archives it. Stages, history and each project's release notes language are kept in the active profile's `releases.json` (the root's, common to all profiles, with `share_profiles: true`). Agents use three commands: `hermes pilotage stage <project>`, `hermes pilotage preview <project>` and `hermes pilotage draft <project> --changelog-file <file> --try "…"` (add `--release-version <x.y.z>` to specify a version).
- **Its own data**, in `plugin-data/pilotage/`: the Communications queue, snapshot and log, set-aside drafts and projects, project images, the bounds and last reading of the automatic desks and, while the desks are blocked, the limit to give back, under your profile's Hermes home; the indicators' results and, through three hooks, the date, session, kind, rule (its name and a short description) and choice of each question or approval an agent asks you (never the question, the command or your answer), each profile's under its own Hermes home, or together under the Hermes root with `share_profiles: true`. `communications.data_dir` moves the Communications files and `communications.validation_state` the list of validated posts; the `PILOTAGE_DATA_DIR` environment variable moves all the rest. The « last visit » time and text drafts stay in the page's local storage, kept apart for each profile. The page opens at once on the last figures kept in this browser's local storage for up to seven days, then refreshes them; each block appears as soon as its own data arrives.
- **Network**: with every module off, only Hermes's own price lookup, which the indicators use to estimate the cost of a card and which may download a public price list. The modules you turn on add the Cloudflare API (Web Analytics, D1 feedback) with the token you name in `token_env` (sent over HTTPS to `api.cloudflare.com` only; a redirect is refused), your Gatus instance, and each product site's home and legal pages (security headers). Only `http`/`https` addresses without a login part are fetched or shown as links; a product's site, its legal pages (paths on the site, like `/legal`) and every redirect must reach a public address, while Gatus may sit on your local network. With the request form on, a voice note you record (the page asks for the microphone) is transcribed by the speech-to-text you set under `stt:` in Hermes, which may be an online service, or by your own [`requests.transcribe_command`](docs/configuration.md#request-form), with `stt:` as its fallback; the audio is a temporary file, deleted afterwards, and is never attached. Communications calls your Buffer MCP server and a model, as below.
- **Background work**: while the Hermes app is open and visible, the sidebar line re-reads the queue every 30 seconds, also when the Pilotage page is closed. While the page is open, the indicators of the period you look at are recalculated at most every ten minutes in a low-priority process. With Communications on, Hermes checks about once an hour, while the gateway (or `hermes serve`) runs, whether a queued change waits or the posts were last read more than six hours ago, and only then calls Buffer; the page asks for a sync after each queued change, when you click Sync, and when it opens on posts last read more than 15 minutes ago. There is no cron job to create, except for the automatic number of desks and the notice that no card runs any more. While new cards are paused, two more hooks (`pre_llm_call`, `transform_terminal_output`) add one line telling agents so; they keep nothing.
- **Buffer, only with Communications on**: Pilotage reaches it through the Buffer MCP server you set up in Hermes, and Hermes refuses until you allow it in `config.yaml`:

  ```yaml
  plugins:
    entries:
      pilotage:
        mcp_allowlist: [buffer]
  ```

  The grant covers the whole server: Pilotage can then call every one of its tools. It uses `list_posts`, `get_post`, `edit_post` and `create_post`: it reads your draft and scheduled posts, edits their text and dates, and creates drafts. Swapping dates also schedules a draft you validated when its new date is within seven days and fewer than nine posts are scheduled. It never publishes on the spot and never deletes a post; Buffer publishes scheduled posts at their date. With `communications.adapt: true`, adding a channel sends the post's text to the model of the `pilotage_post_adaptation` auxiliary task, through Hermes; Pilotage holds no model key.
- No telemetry, no tracking, no commands besides `git` and, for milestones, `gh`, plus those you set up yourself: a project's `release.test` and `release.site` commands, `requests.transcribe_command` runs your transcription command on each voice note (a list of arguments, no shell); with `queue.idle_card`, `hermes kanban` (create and archive the card). Nothing in the plugin restarts Hermes or the machine.

## Development

```sh
python -m pytest tests
```

Before a stable release, [check the README visuals](docs/releasing.md). The tests use throwaway Kanban databases and never touch your boards. `desktop/plugin.js` is the page; `dashboard/plugin_api.py` is its read and write API, mounted under `/api/plugins/pilotage`.

## Contributors

[![Contributors](https://contrib.rocks/image?repo=Zacaria/hermes-pilotage)](https://github.com/Zacaria/hermes-pilotage/graphs/contributors)

## License

[MIT](LICENSE)

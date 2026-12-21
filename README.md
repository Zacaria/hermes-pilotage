# Pilotage

A control page for the [Hermes Agent](https://hermes-agent.nousresearch.com/docs) Kanban. It answers three questions on one screen: what is waiting on you, what is moving, and what shipped.

![Pilotage overview, dark theme](docs/screenshots/overview-dark.png)

It reads the Kanban boards and native projects of your Hermes install. It keeps no tracker of its own.

- **Waiting on you**: blocked cards that need your answer, one at a time, with reply, park and abandon. Replies can include images, stored as card attachments. With the field empty, the send button reads « OK »: one click comments « OK » and unblocks the card; typing or attaching an image brings the arrow back.
  A one-click « OK » disappears immediately and can be undone for five seconds; the reply is sent after that delay, or immediately when leaving the page. A typed reply or image is sent immediately.
- **Drafts**: a reply, an abandon reason, a request, a new card or a post being edited keeps its text in the page's local storage while you type, so a reload, a Pilotage update or an app restart gives it back (the request panel and the new-card form reopen with it). The draft goes once sent, and after 14 days. Attached images are not kept.
- **Card sheet**: the Kanban task dialog layout in Pilotage's theme, with a status menu, editable description and its comments. The description, result, summary and comments read as fields: each `**Label:**` line (Next action, Outcome, Steps, Done when…) gets its own heading, numbered and dashed lines become lists. Copy the number from its chip at the right of the header, reassign, choose a model, open linked cards, upload attachments and download them all as one ZIP from the icon beside « Attachments »; an opened image zooms (wheel, pinch, double click, − / + buttons, keys − + 0) and pans by dragging; statuses carry coloured icons; blocked cards retain the reply-and-unblock composer.
- **Copy text**: every text in Pilotage (questions, delivery lines, history, card sheets) can be highlighted and copied, although the Hermes app makes its own interface unselectable.
- **Links**: a web address in a card text (questions, delivery lines, history, the card sheet's body and comments) is a link; it opens outside Hermes without opening the card.
- **Queue**: host capacity as one slot per worker, each named by its project (free slots stay empty), queued cards and their reasons, silent agents and quota requeues.
- **Pace**: deliveries per day, idea-to-delivery time, time cards wait on you, retry rate, with 14-day trends. `GET /metrics` also gives `without_owner` / `without_owner_pct` (aliases `sans_toi` / `sans_toi_pct`): deliveries that never waited on you and carry no comment of yours.
- **Projects**: one row per project with its in-progress, ready, blocked and delivered counts (1, 7, 14 or 30 days).
- **Since your last visit**: a line under the column title says what changed since you last looked (« Since your visit yesterday 18:40: 4 delivered, 2 waiting on you ») with **Mark all as seen**; each project shows a « +N » pill next to its name (cards delivered, blocked or created since then) and **Only what changed** filters the column. The visit time is kept in the page's local storage, never on the server; it moves forward after 60 s on the page or when you leave it, not when you open it.
- **New thread**: in the Hermes app, a project's page opens a new Hermes session in the project's main folder, so it is filed under that project in the sidebar.
- **Project page**: the objective on top (the measurable line of the `## Objective`/`## Objectif` section of the main folder's README, or « Objective to be defined » when that section has no figure), the project's 5 most recent Hermes threads (in the Hermes app only; a click opens one), and **New card**: a title and a text create a `triage` card on the project's board, linked to the project (the requests board when the project has none). Nothing is assigned or started.
- **Progressive disclosure**: project checkpoints are keyboard-navigable tabs, initially selecting the first missing checkpoint. The triage view groups repeated title prefixes and expands one card at a time; the first ungrouped card opens initially. Figure definitions are folded under « How it is calculated »; a board with no measured figures shows a sentence instead of an empty table.
- **Quick search**: ⌥⌘K (Ctrl+Alt+K on Linux), the **Search** button at the top of the column, or « Pilotage: search a project or a card » in the Hermes ⌘K palette (⌘K itself belongs to that palette). A few letters find a project or a card of any board by its title, or a card by its number `t_…`; ↑ ↓ choose, Enter opens the project page or the card, Escape closes. On a project page it also offers that project's **New thread** and **New card**. The search runs on the API (20 results at most) and reads only card titles and numbers, never their text. The shortcut can be changed in the Hermes Shortcuts panel.
- **Latest news and History**: what shipped today and yesterday, and a side panel going back one day at a time, filtered by one or several projects.
- **Optional modules**, off by default: a request form that files cards, a product board (analytics, feedback, uptime, security headers) and a Buffer communications planner.

The page follows the Hermes app's theme (light or dark) and works down to a 390 px phone screen. On touch and narrow screens, interactive controls have touch targets at least 44 px wide and 44 px high; no text is under 12 px and text meets AA contrast (4.5:1) in both themes: quieter text takes a theme text colour instead of opacity, and alert or accent text is mixed with the ink (`--red-text`, `--amber-text`). On a phone the figures board lays its five measures on two rows so each label shows in full. The owner's queue uses one name throughout. Card numbers stay searchable and copyable via the icon on each row; the number is also readable in the card sheet. Search results show the project and state, not the board or number. Its corners and pictograms come from the Hermes client, following Hermes v1's shape and icon set.

A failed read is distinguished from an empty result: the project objective offers a retry instead of suggesting that no objective exists, and connection failures are explained in the selected language. A slow objective read shows a quiet progress message after one second.

| Light | Project | Card sheet | Phone |
| --- | --- | --- | --- |
| ![Light theme](docs/screenshots/overview-light.png) | ![Project page](docs/screenshots/project.png) | ![Card sheet](docs/screenshots/card-sheet.png) | ![Phone](docs/screenshots/mobile.png) |

### Addresses

Pilotage's route keeps the open view in its hash query: `project`, `view`, `card`, `history` and `checkpoint` identify a project, list, card, history panel and checkpoint. The French names `projet`, `vue`, `carte`, `historique` and `point` still work; English takes precedence when both are present. Back and Forward restore those views. For a cold start use `https://<host>/?pilotage&project=<slug>`; a card can be linked as `https://<host>/?pilotage&project=<slug>&card=<board>~<task_id>`. Search and the request form remain temporary.

## Install

```sh
hermes plugins install Zacaria/hermes-pilotage
```

Pilotage runs on Linux and macOS (it locks its files with `fcntl`, which Windows lacks). Open the Hermes dashboard or desktop app: Pilotage appears as its own tab. Updates show up in `hermes plugins check-updates` and install with `hermes plugins update pilotage`.

With no settings, Pilotage shows every board of your install in English, with all optional modules off.

## Settings

Settings live in `~/.hermes/pilotage.yaml` (or the path in `PILOTAGE_CONFIG`). Every key is optional. Copy [`pilotage.example.yaml`](pilotage.example.yaml), which lists each key with its default, and keep only what you change:

```yaml
language: fr                 # en (default) or fr
timezone: Europe/Paris
queue:
  stale_hours: 2             # running cards without a heartbeat for this long
owner:
  name: alex                 # your name in card comments
  authors: [alex, desktop]   # comment authors that count as you
```

Unknown keys are silently ignored; invalid values are ignored and produce a warning at the top of the page.

### Project objective

In the project's main folder, add an `## Objective` (or `## Objectif`) section to `README.md`. The project page shows the first paragraph or list item containing a digit as the measurable target; when the section starts with a separate vision paragraph, that is shown too. If the section is absent or contains no digit, the page shows « Objective to be defined » for the target.

```md
## Objective

Help teams organize their work.

Reach 50 active teams by March 2027.
```

### Request form

Adds a « What do you need? » button on every page; it opens a box that files a card for one assignee. At widths below 600 px it sits beside Communications in the bottom bar instead of floating over the page. Its draft is kept when the form closes. Up to 4 images (button, paste or drop; PNG, JPEG, GIF or WebP, 10 MB each) go with the request: they are stored as the card's attachments and listed with their path at the end of its body, so the worker can open them.

```yaml
requests:
  enabled: true
  board: default
  assignee: builder
```

### Products

Adds a board with one row per public product: Cloudflare Web Analytics, a feedback database on Cloudflare D1, Gatus uptime and security headers. Turn on only what you use: an empty section is skipped.

```yaml
products:
  enabled: true
  assignee: builder
  cloudflare:
    account_id: "<account id>"
    token_env: CLOUDFLARE_API_TOKEN
  gatus:
    url: http://gatus.local:8080
```

Tokens are never read from this file. Pilotage asks Hermes for the secret named in `token_env` (the active profile's `.env`, or the environment).

Each figure covers the last 7 days against the 7 before. Hover a figure to see what it counts; a project's page lists each figure with its definition, source and last read time. By default:

| Figure | Counts | Source |
| --- | --- | --- |
| Visits | visits on the product site | Cloudflare Web Analytics |
| Usage | anonymous usage events the product sends (`POST /v1/usage`) | feedback database |
| Sign-ups | addresses confirmed on the interest list | feedback database |
| Feedback | feedback received through the widget, spam excluded | feedback database |

A product can replace a figure with its own query in a `pilotage.json` at the root of its repository. Give each one a `description`: one sentence saying what is counted. Without it, the project page shows the label and source and says the definition is missing.

```json
{
  "project": "my-app",
  "kpis": {
    "actions": {
      "label": "lessons completed",
      "description": "Lessons whose completedAt falls in the period.",
      "d1": "my-app-db",
      "sql": "SELECT … AS week, … AS before, count(*) AS total FROM …"
    }
  }
}
```

The keys are `actions`, `inscrits`, `prospects`, `retours` and `revenus`. The query gets the start of the last 7 days (`?1`) and of the 7 days before (`?2`) as Unix seconds, and returns `week`, `before` and optionally `total`.

### Communications

Pinned at the foot of the project column, with the number of posts waiting for your approval. Shows your scheduled Buffer posts by date. You can reorder them, add or remove a channel, and validate drafts. « Set aside » asks for confirmation, then takes a draft out of the review list and its count without touching Buffer (ids kept in `discarded.json` in the data folder); « Set aside (n) » lists them with « Put back » (one click, no confirmation). A set-aside draft cannot be validated, so a job that only schedules validated posts never picks it up. Pilotage updates Buffer and reads each post back. It never publishes or deletes a post.

```yaml
communications:
  enabled: true
  organization_id: "<buffer organization id>"
  channels: {linkedin: "<channel id>", x: "<channel id>"}
  projects: {"my-app": my-app}   # Buffer tag -> Hermes project slug
```

The queue is applied by `buffer_sync.py`, which needs the Buffer MCP server set up in Hermes. Run it every 15 minutes as a no-agent cron job:

```sh
hermes cron create "every 15m" --no-agent --script "$HERMES_HOME/plugins/pilotage/buffer_sync.py"
```

## What Pilotage reads, writes and calls

- **Reads**: every Kanban board and the native project list of your Hermes install, each assignee profile's `config.yaml` (its worker limit), each project folder's `README.md` and `origin` remote (through `git`), and its own settings file `pilotage.yaml`.
- **Writes to the Kanban only when you click**: Reply, Park, Abandon, Resume, Reassign, New card, Set aside / Take back a project, and the optional request form. Each is one Hermes Kanban action on that card; nothing runs on its own.
- **Its own data**: the Communications queue, set-aside drafts and logs go in the plugin's data folder. The « last visit » time stays in the page's local storage.
- **Network, only for the modules you turn on**: the Cloudflare API (Web Analytics, D1 feedback) with the token you name in `token_env`, your Gatus instance, and each product site's home and legal pages (security headers). Only `http`/`https` addresses without a login part are fetched or shown as links; a product's site, its legal pages (paths on the site, like `/legal`) and every redirect must reach a public address, while Gatus may sit on your local network. Buffer is reached through the Buffer MCP server you set up in Hermes, to reorder, edit and validate the posts you act on (never to publish or delete one), and post adaptation calls the model alias you choose through Hermes.
- **Background process**: with Communications on, a sync click starts `buffer_sync.py` once in the background; the cron job above runs it every 15 minutes if you create it.
- No telemetry, no tracking, no shell commands besides `git`.

## Development

```sh
python -m pytest tests
```

The tests use throwaway Kanban databases and never touch your boards. `desktop/plugin.js` is the page; `dashboard/plugin_api.py` is its read and write API, mounted under `/api/plugins/pilotage`.

## License

[MIT](LICENSE)

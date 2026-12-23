# Configuration

Settings live in `~/.hermes/pilotage.yaml` (or the path in `PILOTAGE_CONFIG`). Every key is optional. Copy [`pilotage.example.yaml`](pilotage.example.yaml), which lists each key with its default, and keep only what you change:

```yaml
language: fr                 # en (default) or fr
timezone: Europe/Paris
queue:
  stale_hours: 2             # running cards without a heartbeat for this long
  controller: null           # plugin that offers automatic desks and restarts (see « Slots controller »)
owner:
  name: alex                 # your name in card comments
  authors: [alex, desktop]   # comment authors that count as you
```

Unknown keys are silently ignored; invalid values are ignored and produce a warning at the top of the page.

## Queue view

The one setting kept in Hermes rather than in `pilotage.yaml`. In the Hermes app, open Settings → Plugins → pilotage (the gear on Pilotage's page in the plugin list leads there too), choose **Line** (default), **Queue**, **Forge** or **Workshop**, and save: open pages follow at once. In a terminal, `hermes plugins config pilotage` edits the same setting.

## Slots controller

Optional. Alone, Pilotage sets a fixed number of desks or blocks them. `queue.controller` names another Hermes plugin that also adapts the number to the machine and restarts Hermes. When that plugin does not answer, the page falls back to its own setting and says so.

The controller registers three methods with `ctx.register_rpc` ; the page calls them as `plugin.<controller>.slots.<method>`:

| Method | Parameters | Effect |
|---|---|---|
| `slots.status` | none | reads the setting |
| `slots.set` | `revision`, `mode: fixed`, `count` (1 to 64) | a fixed number |
| | `revision`, `mode: auto`, `auto` | automatic, with `min`, `max`, `drop`, `high`, `swap`, `rise`, `calm`, `low` |
| | `revision`, `mode: blocked`, `restart` | nothing new starts; `restart` is `null` (wait) or `{"target": "hermes" or "vm", "resume": true or false}` |
| `slots.resume` | `revision` | gives the setting of before back |

`slots.status` returns:

```json
{"mode": "auto", "limit": 12, "running": 3, "revision": "opaque", "targets": ["hermes", "vm"],
 "auto": {"min": 4, "max": 16, "drop": 2, "high": 1.5, "swap": 85, "rise": 1, "calm": 10, "low": 1},
 "reading": {"at": 1700000000, "load": 0.57, "swap": 23.1, "changed": null},
 "block": null}
```

- `auto` and `reading` are `null` when there is no automatic mode. The page compares `load` (per processor, shown as a percentage: 1 is 100 %) and `swap` (%) with `auto` to say why the number is what it is. `targets` lists the restarts it can do.
- While blocked, `block` is `{"since", "phase", "restart", "error", "restarted_at", "before"}`: `phase` is `held`, `waiting`, `restarting` or `restoring`, `error` is `launch_failed`, `timeout` or `null`, `before` is the `{"mode", "limit"}` that resume gives back.
- `slots.set` and `slots.resume` return `{"ok": true, "status": …}`, or `{"ok": false, "error": …, "status": …}` with `changed` (stale `revision`: the page asks again when the setting itself is still the same), `restarting`, `invalid` or `failed`. A refused request changes nothing.
- A block is `kanban.max_spawn: 0`, never `max_in_progress: 0`, which Hermes reads as « not set ».

## Model router

Optional: identify routed calls and the JSONL receipts containing their actual models. The defaults disable router matching; `~` in the receipts path is expanded. Missing or unreadable receipts leave routed turns unmeasured.

```yaml
router:
  provider: null
  receipts: null
  session_prefix: ''
```

## Indicator goals

```yaml
goals:
  without_owner: null      # % of deliveries made without you, at least
  autonomy: 97             # % of requests handled without a question or an approval, at least
  correction: 10           # % of follow-up messages that correct the agent, at most
  parallelism: 1.5         # agents at work at the same time on average, at least
  relaunch_minutes: 2      # median minutes before you relaunch an agent, at most
  tokens_per_card: null    # tokens per delivered card, at most
```

`null` removes a goal. A change applies at the next read of the page, without a new calculation.

## Project objective

In the project's main folder, add an `## Objective` (or `## Objectif`) section to `README.md`. The project page shows the first paragraph or list item containing a digit as the measurable target; when the section starts with a separate vision paragraph, that is shown too. If the section is absent or contains no digit, the page shows « Objective to be defined » for the target.

```md
## Objective

Help teams organize their work.

Reach 50 active teams by March 2027.
```

## Request form

Adds a « What do you need? » button on every page; it opens a box that files a card for one assignee. At widths below 600 px it sits beside Communications in the bottom bar instead of floating over the page. Its draft is kept when the form closes. Up to 4 images (button, paste or drop; PNG, JPEG, GIF or WebP, 10 MB each) go with the request: they are stored as the card's attachments and listed with their path at the end of its body, so the worker can open them.

```yaml
requests:
  enabled: true
  board: default
  assignee: builder
```

## Products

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

Each figure covers the last 7 days against the 7 before. Each project's usage cell and usage checkpoint show what its own figure counts and its source; the figure definitions section also shows the last read time. By default:

| Figure | Counts | Source |
| --- | --- | --- |
| Visits | visits on the product site | Cloudflare Web Analytics |
| Usage | anonymous usage events the product sends (`POST /v1/usage`) | feedback database |
| Sign-ups | addresses confirmed on the interest list | feedback database |
| Feedback | feedback received through the widget, spam excluded | feedback database |

A product can replace a figure with its own query in a `pilotage.json` at the root of its repository. Give each one a `description`: one sentence saying what is counted. Without it, the project page shows the label and source and says the definition is missing. For the default usage counter, Pilotage can show the event names observed in the feedback database during the last 7 days; it cannot infer what those names mean. For a custom `actions` query, those event names still come from the feedback database and are not necessarily a breakdown of the custom figure.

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

## Communications

Pinned at the foot of the project column, with the number of posts waiting for your approval. Shows your scheduled Buffer posts by date. You can reorder them, add or remove a channel, and validate drafts. « Set aside » asks for confirmation, then takes a draft out of the review list and its count without touching Buffer (ids kept in `discarded.json` with the other files below); « Set aside (n) » lists them with « Put back » (one click, no confirmation). A set-aside draft cannot be validated, so a job that only schedules validated posts never picks it up. Pilotage updates Buffer and reads each post back. It never publishes or deletes a post.

```yaml
communications:
  enabled: true
  organization_id: "<buffer organization id>"
  channels: {linkedin: "<channel id>", x: "<channel id>"}
  projects: {"my-app": my-app}   # Buffer tag -> Hermes project slug
  adapt: false                   # true: a model rewrites a post when you add it to another channel
```

Set up the Buffer MCP server in Hermes under the name `buffer`, then allow Pilotage to call it, in Hermes's `config.yaml`:

```yaml
plugins:
  entries:
    pilotage:
      mcp_allowlist: [buffer]
```

This grants the whole server: Pilotage can then call every one of its tools. It uses `list_posts`, `get_post`, `edit_post` and `create_post`. Until the line is there, the page says which setting is missing and queued changes wait. Keep the server at its default trust level: one marked `trust: untrusted` asks you to approve each write, which a background sync may not be able to get.

**When it syncs.** There is no cron job to create. Hermes runs a check about once an hour while the gateway (or `hermes serve`) runs (the first one can take up to an hour after it starts). It calls Buffer only when a queued change waits or the posts were last read more than six hours ago, because Buffer limits requests (2,000 per 30 days on a free plan with two channels, shared with your other Buffer tools). When the limit is reached, the page says when Pilotage will try again and the check waits until then. The page also asks for a sync after each queued change, when you click Sync, and when it opens on posts last read more than 15 minutes ago. If it cannot ask, the change stays queued for the hourly run. `hermes plugins idle-tasks pilotage` shows the last run; `hermes plugins idle-tasks pilotage --pause buffer-sync` stops the hourly one (`--resume buffer-sync` restarts it). Starting the Hermes CLI can also run it when it is due: without a connection to Buffer it records why, keeps the last posts, and counts as that hour's run.

**Adaptation.** With `adapt: true`, the text of a post you add to another channel goes to the model of the auxiliary task `pilotage_post_adaptation`. Choose it with `hermes model` (auxiliary models) or under `auxiliary.pilotage_post_adaptation` in `config.yaml`; left unset, Hermes picks it automatically. With `adapt: false`, adding a channel that has no linked post is refused with a message.

**Files.** The queue, the posts last read, the validations (unless `validation_state` names another file), the channel pairs and `buffer-sync.log` are in `communications.data_dir`, or `plugin-data/pilotage/` under the profile's Hermes home. Versions before 3.37 used `pilotage/` there and needed a cron job: move its files or set `data_dir` to that folder, delete the job, and replace `adapt_model_alias` with `adapt: true`.

# Configuration

Settings live in `~/.hermes/pilotage.yaml` (or the path in `PILOTAGE_CONFIG`). Every key is optional. Copy [`pilotage.example.yaml`](pilotage.example.yaml), which lists each key with its default, and keep only what you change:

```yaml
language: fr                 # en (default), fr or de
timezone: Europe/Paris
queue:
  stale_hours: 2             # running cards without a heartbeat for this long
  auto: false                # offers the automatic number of desks (see « Desks: automatic number and restarts »)
owner:
  name: alex                 # your name in card comments
  authors: [alex, desktop]   # comment authors that count as you
```

Unknown keys are silently ignored; invalid values are ignored and produce a warning at the top of the page.

## Queue view

The one setting kept in Hermes rather than in `pilotage.yaml`. In the Hermes app, open Settings → Plugins → pilotage (the gear on Pilotage's page in the plugin list leads there too), choose **Line** (default), **Queue**, **Forge** or **Workshop**, and save: open pages follow at once. In a terminal, `hermes plugins config pilotage` edits the same setting.

## Desks: automatic number and restarts

On Windows, automatic desk counts and restarts are not offered because they need Linux.

Out of the box, the page sets a fixed number of desks or blocks them. Two options need something that runs outside the page, so they are off until you set them up:

```yaml
queue:
  auto: true
  restart:
    watcher: pilotage-restart.service   # systemd unit that follows a block; needed by everything below
    gateway: hermes-gateway.service     # unit of the Hermes gateway: offers « Restart Hermes »
    machine: true                       # offers restarting the whole machine
    notify: discord                     # `hermes send` target told how a restart ended; null: nobody
  idle_card:                            # one blocked card for you when the desks are blocked and nothing runs any more
    board: default
    assignee: alex                      # null: no card
    project: null
    model: null
    provider: null
```

### Automatic number

`pilotage_load.py` reads the load (five-minute average per processor) and the swap, then moves `kanban.max_in_progress` between the bounds chosen on the page. `kanban.max_spawn` follows when it holds a positive number; at 0 (blocked) it is never touched. Running cards are never stopped. A limit changed by hand in `config.yaml` becomes the new maximum.

Hermes runs it every minute. Create `~/.hermes/scripts/pilotage_load.sh`:

```sh
#!/bin/sh
exec "$HOME/.hermes/hermes-agent/venv/bin/python" "$HOME/.hermes/plugins/pilotage/dashboard/pilotage_load.py" --apply
```

then its cron job:

```sh
hermes cron create '* * * * *' --name 'Pilotage load' --no-agent --script pilotage_load.sh --deliver local
```

Only one job may write the limit: remove any other that does. Without `--apply` the script prints its plan and writes nothing. The load is read on Linux only.

### Restarts

A restart outlives Hermes, so a systemd unit follows it. It waits until no card has run for 90 seconds, not for chats in progress. Create `/etc/systemd/system/pilotage-restart.service` with your user and home:

```ini
[Unit]
Description=Pilotage: follow blocked desks and restarts
After=network-online.target hermes-gateway.service
Wants=network-online.target

[Service]
User=alex
Environment=HOME=/home/alex
ExecStart=/home/alex/.hermes/hermes-agent/venv/bin/python /home/alex/.hermes/plugins/pilotage/dashboard/pilotage_restart.py --run
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Then allow your user those actions and nothing else, in `/etc/polkit-1/rules.d/50-pilotage.rules` (leave out the ones you do not offer):

```js
polkit.addRule(function (action, subject) {
  if (subject.user !== "alex") return;
  var target = action.lookup("verb") + " " + action.lookup("unit");
  if (action.id === "org.freedesktop.systemd1.manage-units" &&
      (target === "start pilotage-restart.service" || target === "restart hermes-gateway.service"))
    return polkit.Result.YES;
  if (action.id === "org.freedesktop.login1.reboot" || action.id === "org.freedesktop.login1.reboot-multiple-sessions")
    return polkit.Result.YES;
});
```

```sh
sudo systemctl daemon-reload && sudo systemctl enable pilotage-restart.service
```

Enabled, the unit takes the block up again after the machine restarts; it stops by itself when nothing is blocked. Without the rule, the page answers that the block could not be set and nothing changes.

- **Blocked** has no deadline and survives any restart. Only **Resume**, another setting or a planned restart that succeeded lifts it. A restart that fails leaves the desks blocked, and the page and `notify` say so.
- **From a script**, `pilotage_restart.py --prepare hermes --hours 2` (or `vm`) pauses new cards, restarts once nothing runs, then gives the limit back. Past the delay nothing restarts and the pause is lifted. `--cancel` cancels it; without an option it prints the state.
- While `kanban.max_spawn` is 0, whoever set it, agents are told so at each turn and after a `hermes kanban dispatch` that starts nothing, so that none of them looks for a fault. This needs Pilotage enabled in the profiles that run your cards.

### Files and API

The bounds and the last reading are in `load.json`, the block and its restart in `restart.json`, in `plugin-data/pilotage/`. `GET /queue` gives the setting in `slots`:

```json
{"mode": "auto", "limit": 12, "running": 3, "revision": "opaque", "targets": ["hermes", "vm"],
 "auto": {"min": 4, "max": 16, "drop": 2, "high": 1.5, "swap": 85, "rise": 1, "calm": 10, "low": 1},
 "reading": {"at": 1700000000, "load": 0.57, "swap": 23.1, "changed": null},
 "block": null}
```

- `auto` and `reading` are `null` when `queue.auto` is off; `targets` lists the restarts set up. `load` is per processor: 1 is 100 % on the page.
- While blocked, `block` is `{"since", "phase", "restart", "error", "restarted_at", "before"}`: `phase` is `held`, `waiting`, `restarting` or `restoring`, `error` is `launch_failed`, `timeout` or `null`, `before` is the `{"mode", "limit"}` that resume gives back.
- `POST /queue/slots` takes `revision` and `action`: `resume`, or `set` with `mode: fixed` and `count` (1 to 64), `mode: auto` and `auto`, or `mode: blocked` and `restart` (`null`, or `{"target": "hermes" or "vm", "resume": true or false}`). It answers `{"ok", "status"}`, with `error` when refused: `changed` (stale `revision`), `restarting`, `invalid` or `failed`. A refused request changes nothing.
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

## Milestone tests

A project that publishes [milestones](features.md#milestones) names its test command in `pilotage.json` at the root of its repository, committed with the code it tests:

```json
{"release": {"test": "npm ci && npm test"}}
```

Pilotage runs it through the shell (`cmd.exe` on Windows) in a fresh clone of the published commit, so it must install what it needs. It fails on a non-zero exit or after 30 minutes. It does not receive `HERMES_*`, `PILOTAGE_*` or variables whose name contains `KEY`, `TOKEN`, `SECRET`, `PASSWORD` or `CREDENTIAL`, and gets a temporary `HERMES_HOME`. The last 20 lines of its output are shown on the page when it fails.

### Sites

A project whose site has testers adds `site` to the same block ([how it works](features.md#sites)):

```json
{"release": {
  "test": "npm ci && npm test",
  "site": {
    "url": "https://example.com",
    "deploy": "npm ci && npm run deploy",
    "preview_url": "https://preview.example.com",
    "preview": "npm ci && npm run deploy:preview",
    "database": {"public": "app", "preview": "app-preview"},
    "env_file": "~/.config/example/deploy.env"
  }
}}
```

- `deploy` and `preview` run through the shell in a fresh clone of the commit, like `release.test`, with `RELEASE_COMMIT` and `RELEASE_VERSION` set. They include the database migrations and must be safe to run twice.
- Each deployment must serve `/version.txt` with its commit (7 to 40 characters; other words are allowed), without a login: `mkdir -p public && echo "$RELEASE_VERSION $RELEASE_COMMIT" > public/version.txt` before the build is usually enough.
- `database` names the two databases, which must differ, or is `false` when the site stores nothing. Pilotage trusts these names: the two commands must really use them.
- `env_file` is optional: `KEY=VALUE` lines with the credentials both commands need, kept outside the repository (absolute, or starting with `~`), readable by you alone. Its values are replaced by `***` in the output shown on the page. A command line tool already signed in on the machine needs none.

The milestone card goes to `requests.assignee` (in triage when unset) on the project's board, else on `requests.board`; the request form itself may stay off.

## Request form

Adds a « What do you need? » button on every page; it opens a box that files a card for one assignee. At widths below 600 px it sits beside Communications in the bottom bar instead of floating over the page. Its draft is kept when the form closes. Up to 4 images (button, paste or drop; PNG, JPEG, GIF or WebP, 10 MB each) go with the request: they are stored as the card's attachments and listed with their path at the end of its body, so the worker can open them. Paste or drop on the widget, including its header or closed button; a drop on the closed button opens the form. Unsent images survive closing the form and navigating away in the same running page, but are kept only in memory, not localStorage, and are lost on page reload or app restart. They remain after a failed send and are cleared after a successful send or individual removal.

The microphone button records a voice note (at most 5 minutes; the page needs HTTPS or localhost and microphone access). Hermes transcribes it with the speech-to-text set under `stt:` and appends the text to the box, to read and correct before sending. The audio is not kept or attached. The same microphone also sits on the card reply field.

`requests.transcribe_command` replaces that transcription with a command of your own, for example one that runs on a faster machine. It is a list of arguments, run without a shell; Pilotage adds the path of the audio file as the last one. The command prints the text on its standard output and exits with 0. When it exits with another code, cannot start or takes more than 170 seconds, Pilotage transcribes with `stt:` instead. Give absolute paths: the command runs with the environment of the Hermes process. The file is deleted afterwards.

```yaml
requests:
  transcribe_command: [python3, /opt/stt/transcribe.py]
```

```yaml
requests:
  enabled: true
  board: default
  assignee: builder
```

Another plugin's page can show the same button by rendering `window.PilotageRequest` with its project's slug. The card heading names the page where the request came from; nothing shows while requests are off. Render it as a sibling immediately after the page root, from a component with another name (a plain script would otherwise overwrite `window.PilotageRequest` with itself):

```js
function RequestSlot() {
  const [, redraw] = useState(0);
  useEffect(() => { const ready = () => redraw(n => n + 1); window.addEventListener('pilotage-request', ready); return () => window.removeEventListener('pilotage-request', ready); }, []);
  return window.PilotageRequest ? h(window.PilotageRequest, {project: 'my-project'}) : null;
}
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

A usage ping may carry `code` and `label` together: the code identifies a use case and the label describes it. The board lists current use cases per project. The feedback database's `usage_events` table needs nullable TEXT columns `code` and `label`; both are null for uncoded pings.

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

# Configuration

Settings live in `~/.hermes/pilotage.yaml` (or the path in `PILOTAGE_CONFIG`). Every key is optional. Copy [`pilotage.example.yaml`](pilotage.example.yaml), which lists each key with its default, and keep only what you change:

```yaml
language: fr                 # en (default), fr or de
timezone: Europe/Paris
queue:
  stale_hours: 2             # running cards without a heartbeat for this long
  auto: false                # offers the automatic number of desks (see « Desks: automatic number and notice »)
owner:
  name: alex                 # your name in card comments
  authors: [alex, desktop]   # comment authors that count as you
```

Unknown keys are silently ignored; invalid values are ignored and produce a warning at the top of the page.

## Queue view

The one setting kept in Hermes rather than in `pilotage.yaml`. In the Hermes app, open Settings → Plugins → pilotage (the gear on Pilotage's page in the plugin list leads there too), choose **Line** (default), **Queue**, **Forge**, **Trattoria**, **Bistrot** or **Workshop**, and save: open pages follow at once. In a terminal, `hermes plugins config pilotage` edits the same setting.

## Profiles: private by default, shared on request

Each Hermes profile sees its own data: the sessions read for the indicators, card models and what a running worker does, the recorded questions and approvals, milestone drafts, and the text drafts and last figures kept in the browser. Kanban boards are shared by all profiles, so every profile sees the same cards. By default, Pilotage shows only non-archived projects attached to the active profile.

With several profiles, tokens and cost per card are then « not measured »: a card's runs may belong to another profile. To show non-archived projects attached to any installed profile and make indicators, session reads, events and milestone drafts cover the whole install, set this in the `pilotage.yaml` of the Hermes root (the default profile):

```yaml
share_profiles: true
```

The same line in a named profile's own file changes nothing and gives a warning. Shared visibility does not attach a project to the active profile: attach it in Hermes before creating a card for it, or Hermes cannot link the card to that project. Text drafts and figures kept in the browser are never shared.

Each mode has its own files, so switching never mixes them and deletes nothing: `events-<profile>.db` and `indicators-<profile>.db` in the profile's `plugin-data/pilotage/`, `events.db` and `indicators.db` in the root's when shared. `releases.json` (milestone stages, drafts and history) is the profile's own, or the root's when shared. Versions before 3.70 always shared: `share_profiles: true` finds that history again, and without it a named profile starts with no milestone history while the default profile keeps the old `releases.json`.

`PILOTAGE_DATA_DIR` puts these files in one folder of your choice, where `releases.json` is common to every profile that uses it.

## Desks: automatic number and notice

On Windows, automatic desk counts are not offered because they need Linux.

Out of the box, the page sets a fixed number of desks or blocks them. Two options need a cron job, so they are off until you set them up:

```yaml
queue:
  auto: true
  idle_card:                            # one blocked card for you when the desks are blocked and no card runs any more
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

### Notice when no card runs

Pilotage never restarts Hermes or the machine. It only sees cards: no running card does not mean that no profile has a conversation in progress. To prepare a restart, choose **Blocked**; running cards finish and nothing new starts. A cron job can then tell you, once per block, when no card has run for 90 seconds. Check that no conversation is in progress in any profile, restart yourself, then choose **Resume**.

Create `~/.hermes/scripts/pilotage_block.sh`:

```sh
#!/bin/sh
exec "$HOME/.hermes/hermes-agent/venv/bin/python" "$HOME/.hermes/plugins/pilotage/dashboard/pilotage_block.py" --notify
```

then its cron job, with the place where you want the message:

```sh
hermes cron create '* * * * *' --name 'Pilotage notice' --no-agent --script pilotage_block.sh --deliver discord
```

It prints the notice when there is one and nothing otherwise, so nothing else is sent. The same job files the `queue.idle_card` card, and puts it away if the block was lifted. Without an option, `pilotage_block.py` prints the state.

- **Blocked** has no deadline and survives any restart. Only **Resume** or another setting lifts it.
- While `kanban.max_spawn` is 0, whoever set it, agents are told so at each turn and after a `hermes kanban dispatch` that starts nothing, so that none of them looks for a fault. This needs Pilotage enabled in the profiles that run your cards.

### Files and API

The bounds and the last reading are in `load.json`, the block in `block.json`, in `plugin-data/pilotage/`. `GET /queue` gives the setting in `slots`:

```json
{"mode": "auto", "limit": 12, "running": 3, "revision": "opaque",
 "auto": {"min": 4, "max": 16, "drop": 2, "high": 1.5, "swap": 85, "rise": 1, "calm": 10, "low": 1},
 "reading": {"at": 1700000000, "load": 0.57, "swap": 23.1, "changed": null},
 "block": null}
```

- `auto` and `reading` are `null` when `queue.auto` is off. `load` is per processor: 1 is 100 % on the page.
- While blocked, `block` is `{"since", "before"}`: `since` is `null` when the block was set outside Pilotage, `before` is the `{"mode", "limit"}` that resume gives back.
- `POST /queue/slots` takes `revision` and `action`: `resume`, or `set` with `mode: fixed` and `count` (1 to 64), `mode: auto` and `auto`, or `mode: blocked`. It answers `{"ok", "status"}`, with `error` when refused: `changed` (stale `revision`), `invalid` or `failed`. A refused request changes nothing.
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

On GitHub, `"generate_notes": true` next to `test` (per deliverable when you declare several) appends GitHub's generated notes, the merged pull requests and their authors, below the changelog you reviewed. They are not part of that review. Off by default.

### Independent deliverables

One repository can declare named deliverables in the committed root `pilotage.json`:

```json
{"release": {"deliverables": {
  "web": {"test": "npm test", "version_file": "web/VERSION"},
  "desktop": {"test": "npm run test:desktop", "version_file": "desktop/VERSION"}
}}}
```

Names are lowercase ASCII letters, digits, `_` or `-`, beginning with a letter or digit, up to 64 characters. Each block has its own required `test` and optional `site` with the same fields and safeguards as below. Commands run at the repository root. Optional `version_file` reads a plain version from a path such as `web/VERSION` (only letters, digits, `_` and `-` in directory components); without it, the existing root version detection and `--release-version` rules apply. Each selected commit must contain the selected deliverable's configuration. A deliverable's site commands and addresses must actually target its own deployment and databases: Pilotage cannot inspect shell commands to enforce isolation.

Named state, history, locks and pending drafts are separate; refs are `refs/heads/pilotage/<name>/stable` and `refs/tags/pilotage/<name>/v<version>`. Rollback advances only that named stable ref, but each ref contains the **entire repository tree** at its selected commit: it does not merge or preserve newer files from another deliverable. Deployment commands must select only their own artifacts and resources. A site deployment happens before the stable ref update; if that update fails, the deployed site may already have changed and needs attention. Existing unselected releases retain their original state, `stable` branch and `v<version>` tags; no migration is automatic. Renaming a deliverable starts a separate history and leaves old refs and state intact. Namespaced Git refs are shared by all projects pointing at the same origin; do not configure the same name for unrelated projects using that origin.

The milestone shows commit titles reachable from the default branch but not stable, excluding merge commits and titles beginning with `wip` (case-insensitive). For a named deliverable with a `version_file`, the list only includes commits touching that file's directory; otherwise it covers the repository. Without a stable ref there is no comparison list. The release API exposes these titles as `unpublished` (an array); the displayed count is its length. The parallel `unpublished_tickets` array contains a ticket ID or null for each title. A copy icon appears only when a single ticket is identified from a local or cached origin branch named `<prefix>/t_<eight hex digits>-…`, on that branch's first-parent history before the default branch's first-parent history. The prefix need not match the project slug. Deleted branches can also be identified from canonical two-parent Git merge subjects naming the merged branch; only the second parent's first-parent commits not already reachable from the first parent are attributed. Conflicting evidence is omitted. Arbitrary commit titles, custom merge subjects, fast-forwarded deleted branches and merges into a ticket branch do not establish this provenance. Cached remote refs can remain after remote deletion until pruned; merge subjects are Git metadata and can be manually written, not proof of authenticity.

API: `GET /projects/{slug}/release/deliverables` returns `{"deliverables": ["web", "desktop"]}` from the default branch as last fetched, without contacting `origin`. For the existing `GET /projects/{slug}/release` and all `POST /projects/{slug}/release/{stage,language,prepare,revise,cancel,publish,back}` endpoints, pass the optional query parameter `deliverable=web`; response and request bodies otherwise remain unchanged. Omitting it selects the legacy release. CLI: add `--deliverable web` to `hermes pilotage stage`, `preview` or `draft`.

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

The microphone button records a voice note (at most 5 minutes; the page needs HTTPS or localhost and microphone access). Hermes transcribes it with the speech-to-text set under `stt:` and appends the text to the box, to read and correct before sending. The audio is not kept or attached.

**Where the audio goes.** `stt:` can be local or online. With no provider chosen, Hermes uses its Nous online transcription when the profile is signed in to an account that includes it, and local Whisper otherwise. To keep voice notes on the machine, set `stt.provider: local` in Hermes's `config.yaml`. The same microphone also sits on the card reply field.

`requests.transcribe_command` replaces that transcription with a command of your own, for example one that runs on a faster machine. It is a list of arguments, run without a shell; Pilotage adds the path of the audio file as the last one. The command prints the text on its standard output and exits with 0. When it exits with another code, cannot start or takes more than 170 seconds, Pilotage transcribes with `stt:` instead: **if `stt:` is an online service, the audio is sent there**. Give absolute paths: the command runs with the environment of the Hermes process. The file is deleted afterwards.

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

Tokens are never read from this file. Pilotage asks the Hermes SDK for the secret named in `token_env` (the active profile's `.env`, or the environment). The supported names are `CLOUDFLARE_API_TOKEN` (default) and `PILOTAGE_CLOUDFLARE_TOKEN`; another name produces an error on product requests. Both are optional when Cloudflare is not used.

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

Pinned at the foot of the project column, with the number of posts waiting for your approval. Shows your scheduled Buffer posts by date. You can reorder them, add or remove a channel, and validate drafts. « Set aside » asks for confirmation, then takes a draft out of the review list and its count without touching Buffer (ids kept in `discarded.json` with the other files below); « Set aside (n) » lists them with « Put back » (one click, no confirmation). A set-aside draft cannot be validated, so a job that only schedules validated posts never picks it up. Pilotage updates Buffer and reads each post back. It never publishes on the spot and never deletes a post, but a scheduled post is published by Buffer at its date: see « Scheduling » below.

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

**Scheduling.** Buffer publishes a scheduled post by itself at its date. Editing or moving a scheduled post keeps it scheduled. Validating a draft does not schedule it; swapping its date with another post does, when you validated it, its new date is within seven days and fewer than nine posts are scheduled. Any other draft stays a draft, including the ones Pilotage creates. Removing a channel turns its scheduled post back into a draft.

**Adaptation.** Off by default. With `adapt: true`, the text of a post you add to another channel goes to the model of the auxiliary task `pilotage_post_adaptation`. Choose it with `hermes model` (auxiliary models) or under `auxiliary.pilotage_post_adaptation` in `config.yaml`; left unset, Hermes picks it automatically. That model may be online. The rewritten text is saved in Buffer as a draft, for you to read and validate; it is refused when it adds a link. With `adapt: false`, adding a channel that has no linked post is refused with a message.

**Files.** The queue, the posts last read, the validations (unless `validation_state` names another file), the channel pairs and `buffer-sync.log` are in `communications.data_dir`, or `plugin-data/pilotage/` under the profile's Hermes home. Versions before 3.37 used `pilotage/` there and needed a cron job: move its files or set `data_dir` to that folder, delete the job, and replace `adapt_model_alias` with `adapt: true`.

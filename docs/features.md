# Features

Everything Pilotage shows and does, in detail. The [README](../README.md) gives the short tour.

## On the page

The page opens at once on the last figures kept in this browser's local storage for up to seven days, then refreshes them. Each block appears as soon as its own data arrives.

- **Pictograms**: a provider logo before each model, the project's image or initials beside its name, round initials for a profile, and one icon per state and section.
- **Waiting on you**: blocked cards that need your answer, one at a time, with reply, park and abandon. On wide screens, select any waiting card from the scrolling list beside the deck; the current card stays highlighted as you navigate. « See all » replaces the deck and list with all cards. Replies can include images, stored as card attachments. A reply can be dictated with the microphone when the request form module is on. With the field empty, the send button reads « OK »: one click comments « OK » and unblocks the card; typing or attaching an image brings the arrow back.
  Every reply, including « OK », text, images and restart, can be undone for five seconds before sending (or sends immediately when leaving the page). Sending, sent and failed states stay visible while the rest of the page remains usable. Text and images return on undo or failure.
- **Drafts**: a reply, an abandon reason, a request, a new card or a post being edited keeps its text in the page's local storage while you type, apart for each profile, so a reload, a Pilotage update or an app restart gives it back (the request panel and the new-card form reopen with it). The draft goes once sent, and after 14 days. Attached images are not kept.
- **Card sheet**: the editable description is expanded above the latest update and reply field; comments follow newest first. Sending a blocked-card reply closes the sheet immediately and shows the five-second undo toast; cancelling reopens the sheet with the reply restored. The update, description, result and comments read as fields: each `**Label:**` line (Next action, Outcome, Steps, Done when…) gets its own heading, numbered and dashed lines become lists. Copy the number from its chip at the right of the header, reassign, choose a model, open linked cards, upload attachments and download them all as one ZIP from the icon beside « Attachments »; an opened image zooms (wheel, pinch, double click, − / + buttons, keys − + 0) and pans by dragging; status is at the top of the side column, or on its own row under the title on a phone, with coloured icons; blocked cards retain the reply-and-unblock composer.
- **Copy text**: every text in Pilotage (questions, delivery lines, history, card sheets) can be highlighted and copied, although the Hermes app makes its own interface unselectable.
- **Links**: a web address in a card text (questions, delivery lines, history, the card sheet's body and comments) is a link; it opens outside Hermes without opening the card.
- **Queue**: the desks and the cards on them, redrawn from the real boards every ten seconds while the page is visible. The plugin setting **Queue view** chooses the drawing (see [Configuration](configuration.md#queue-view)):
  - **Line**, the default: a plain rail that needs no image: scheduled, ready, at work, waiting on you, and other blocked when there are any. It is also what shows when another view cannot be drawn.
    - At work, one place per desk. Each card shows its project's logo or initials, a pictogram of what it does, its model, one to three stacked dots for how hard it thinks, and a bar of four marks that fill at 1, 20, 50 and 100 turns. The pictogram pulses slowly while the card moves; a still moon means silent for more than 15 minutes, a crossed-out signal no news.
    - A dashed square is a free desk, a hatched one is closed, a dashed border around a logo means the desk closes after its card. Past 16 desks, the empty ones shrink below the cards at work.
    - **Enlarge** opens the register: one row per card at work, with its title, then every card of the other rooms. In the page, a room shows 12 cards at most, with « +N » for the others.
    - Hover a card, or reach it with the keyboard, to read its title, how hard it thinks, then its project, state, model, turns and measured tokens. Select it to open the card; by touch, the first press opens the bubble and the second one the card.
  - **Queue**: a small house seen from above. Each open card is a robot wearing its project's logo or initials; select it to open the card.
    - Ready cards wait outside at the entrance and the next six scheduled cards sleep on the benches, with « +N » for the later ones.
    - Running cards sit at a desk, one robot per card. Its gesture and its screen follow the worker's last tool call: writing, running a command, reading, browsing the web, delegating, thinking, or silent for more than 15 minutes.
    - Blocked cards sit in one of the two waiting rooms next to the exit: « Waiting on you » contains only cards needing the owner; `capability` (an agent is stuck), `dependency` and `transient` cards go to « Other blocked » with their reason, also shown among the project's other cards. Cards of set-aside projects go to « Other blocked » too. An answered card goes back to a desk; a delivered card leaves through the exit with its parcel.
    - **Enlarge** opens the house over the page with every robot, its project name and 44 px targets; the compact house shows « +N » when a room is full.
  - **Forge**: a roof at night with the same rooms. Work happens on the open roof; walls close the other zones: ready cards wait behind a glass railing, scheduled ones sleep behind bricks, paper screens light up behind the cards waiting on you and blocked ones stand behind a barricade. Heroes go from one zone to the other by the doors. Each open card is a hero in its project's colour, with the project's plate beside it. The hero depends on the model that did most of the card's turns, or the planned model before the first turn: Haiku, Sonnet, Opus, GPT, or another. Its aura grows at 20, 50 and 100 turns. Select a hero to open the card, a plate to light up one project.
  - **Trattoria** and **Bistrot**: Italian and French kitchens with the Forge's rooms and doors. Each card is a cook selected by model; the dish or pot grows with turns and the hat shows thinking level.
  - **Workshop**: the same rooms as a workshop. Each open card is a robot whose shape depends on the same model as in the Forge, with its project's logo on the chest. At work, its screens show what it does and pile up at 20 and 50 turns, then turn red at 100. The exact model and turns are in the card sheet.
  - **Card bubble**, in all factory scenes: hover a card's character, or reach it with the keyboard, to read its title and, except in Queue, how hard it thinks. By touch, the first press opens the bubble and the second one the card.
  - **How hard a card thinks**, in Line, Forge, both kitchens and Workshop: light, normal or intense, from the reasoning tokens per model call its worker has used so far (under 150, up to 750, above). The Forge and the Workshop show it as a violet halo behind the head: dots, a ring, then a ring with rays. The bubble adds the setting in force, the card's reasoning effort or else its profile's: « Intense thinking · set to high ». Nothing shows before five calls, or when the provider does not count reasoning tokens.
  - Queue, Forge, Trattoria, Bistrot and Workshop come from [havesome-factories](https://github.com/Zacaria/havesome-factories), included in the plugin at a fixed version ([how to change it](scenes.md)): nothing is downloaded. If one cannot be drawn, Line takes its place with a **Retry** button.
  - **Desks** is Hermes's real limit, one setting with three modes. The button at the top of the queue opens it over the drawing, which does not move; on a phone it is a sheet at the bottom of the screen. Choose, then **Apply**: until then nothing changes, and the panel says what is in place and what would replace it (« 14 desks → 10 desks »). Closing the panel drops the choice. Once applied, « Undo » gives the setting of before back for 8 seconds. Running cards are never stopped: a desk that closes finishes its card first (« closes after this card »), closed desks stay in sight, dark.
    - **Fixed**: a number from 1 to 64, written to `kanban.max_in_progress` in Hermes's `config.yaml`, and to `kanban.max_spawn` with it when that key already holds a positive number. The dispatcher reads it at its next pass, without a restart.
    - **Auto**: the number follows the load of the machine between a minimum and a maximum; the thresholds are under « When desks close and reopen ». The page shows the current load, in percent of the machine (100 %: every processor is busy), and why the number is what it is. It needs `queue.auto` and [a cron job](configuration.md#automatic-number).
    - **Blocked**: `kanban.max_spawn: 0`, so no new card starts until **Resume**, which gives the setting of before back. It survives a restart of Hermes. Pilotage never restarts Hermes or the machine: once nothing runs, the page reminds you to check that no conversation is in progress in any profile before you do. [A cron job](configuration.md#notice-when-no-card-runs) can send you that notice and file one card (`queue.idle_card`), archived when cards start again.
    - The page says so when a limit per profile (`max_in_progress_per_profile`) keeps the desks from filling. The setting is hidden when Hermes's configuration is managed or locked.
  - **Queue details** unfolds queued and other blocked cards and their reasons, silent agents and quota requeues. A warning icon marks ready cards with no assigned profile, even when another reason for waiting is displayed; its explanation is available to screen readers and on hover.
- **Pace**: deliveries per day, idea-to-delivery time, time cards wait on you, retry rate, with 14-day trends. An error icon opens details and retries the affected figures; retained figures may be stale. `GET /metrics` also gives `without_owner` / `without_owner_pct` (aliases `sans_toi` / `sans_toi_pct`): deliveries that never waited on you and carry no comment of yours.
- **Indicators**: The overview opens with Pace and autonomy, then the queue and what waits for you. Desktop shows eight figures in one row; below 900 px, four appear first and a button reveals the other four in a second row, including while figures load. The autonomy figures are delivered without you, requests handled without intervention, average parallelism and tokens per delivered card. The indicators page has four tabs, Delivery, Autonomy, Flow and Goals. Each tab gives its figures with the previous period of the same length, daily trend charts, a table by project and, folded, how each figure is calculated. A figure that cannot be measured says « not measured », never 0. See [Indicators](#indicators).
- **Projects**: The overview rack also counts cards in the queue (`ready` across all active boards, including cards without a project). Cards running, blocked or in `todo` are not counted in that queue figure. One row per project shows its in-progress, ready, blocked and delivered counts (1, 7, 14 or 30 days). « In progress » counts agents at work, as the queue does; cards in review, which no agent holds, are counted apart. A project without an image shows its initials on a patterned tile.
- **Since your last visit**: a line under the column title says what changed since you last looked (« Since your visit yesterday 18:40: 4 delivered, 2 waiting on you ») with **Mark all as seen**; each project shows a « +N » pill next to its name (cards delivered, blocked or created since then) and **Only what changed** filters the column. The visit time is kept in the page's local storage, never on the server; it moves forward after 60 s on the page or when you leave it, not when you open it.
- **New thread**: in the Hermes app, a project's page opens a new Hermes session in the project's main folder, so it is filed under that project in the sidebar.
- **Project page**: the objective on top (the measurable line of the `## Objective`/`## Objectif` section of the main folder's README, or « Objective to be defined » when that section has no figure), the project's 5 most recent Hermes threads (in the Hermes app only; a click opens one), and **New card**: a title and a text create a `triage` card on the project's board, linked to the project (the requests board when the project has none). Nothing is assigned or started.
- **Project image**: select the image beside the project title to choose, change or remove it, including on parked projects. PNG, JPEG, GIF, WebP and SVG files up to 10 MB are resized to 128 px on the device before sending. The image is stored in the plugin's data folder. Changes can be undone for eight seconds.
- **Progressive disclosure**: project checkpoints are keyboard-navigable tabs, initially selecting the first missing checkpoint. The triage view groups repeated title prefixes and expands one card at a time; the first ungrouped card opens initially. A usage ping may carry `code` and `label` together; the board lists current use cases per project. The feedback database's `usage_events` table needs nullable TEXT `code` and `label` columns (both null for uncoded pings). Click a measured Usage figure to see its event breakdown, or its custom definition and source. Figure definitions are folded under « How it is calculated »; a board with no measured figures shows a sentence instead of an empty table.
- **Quick search**: ⌥⌘K (Ctrl+Alt+K on Linux), the **Search** button at the top of the column, or « Pilotage: search a project or a card » in the Hermes ⌘K palette (⌘K itself belongs to that palette). A few letters find a project or a card of any board by its title, or a card by its number `t_…`; ↑ ↓ choose, Enter opens the project page or the card, Escape closes. On a project page it also offers that project's **New thread** and **New card**. The search runs on the API (20 results at most) and reads only card titles and numbers, never their text. The shortcut can be changed in the Hermes Shortcuts panel.
- **Latest news and History**: what shipped today and yesterday, and a side panel going back one day at a time, filtered by one or several projects. Cards with no project are listed under « No project » until a project filter is chosen.
- **Optional modules**, off by default: a request form that files cards, a product board (analytics, feedback, uptime, security headers) and a Buffer communications planner.

## In the chat sidebar

In the Hermes app, the sidebar groups chats by agent. Under each agent's name, Pilotage adds one line when that agent's profile has cards at work or cards waiting on you: « 2 at work · 1 waiting on you ». An agent with neither shows nothing.

- Open the line to list those cards, the ones waiting on you first; close it again to keep the count only.
- Select a card to open its sheet in Pilotage, where you can answer it.
- The line reads the same data as the queue and refreshes every 30 seconds while the window is visible. If a reading fails, the last counts stay.
- A card counts for the profile it is assigned to. Cards with no profile, and ready, scheduled or other blocked cards, are only on the Pilotage page.
- The line shows wherever the Hermes app lists chats under an agent's name. The web dashboard has no such list.

## Models used on cards

Each card lists the models observed across all its runs, sorted by response count. One turn is one model response. The card sheet gives them under its title, then each run and the reasoning efforts observed. The plugin reads each run's worker session from its profile's session store when it is the active profile or [profiles are shared](configuration.md#profiles-private-by-default-shared-on-request), excluding auxiliary usage and subagent sessions. For routed calls it reads configured JSONL receipts; calls without matching completed receipts are unmeasured, and route names are never presented as models. For each model, the measured thinking level uses the same thresholds as « How hard a card thinks » across all the card's runs of that model; a working card's bubble instead shows its current run. Tokens include input, output, cache reads and writes, excluding auxiliary calls and subagents; the Indicators table includes auxiliary calls and can therefore be a little higher. A card with no measured model says so; an unknown level or token count is left out. See [router settings](configuration.md#model-router).

## Indicators

The `daily` series covers local calendar days, oldest first: at least 14 days, or the selected period if longer. Today is partial. Charts leave gaps for unmeasured days, distinguish measured zeroes, and show configured goals as dashed lines. Token usage is counted on the day it was first seen.

Choose a preset or enter inclusive **From** and **to** dates and select **Apply**; dates must be ordered and cannot extend past today in the configured timezone. Drag horizontally across a chart with a mouse or finger to select the days at either end (in either direction); a vertical touch scrolls the page. A click or tap inspects a day without changing the period; arrow keys, Home and End inspect chart days too. **Undo** restores the preceding custom selection or preset; choosing a preset clears that undo history. The `start_date` and `end_date` URL parameters preserve a custom selection for sharing, reload, and browser Back/Forward. Data can take time to recalculate; the page indicates when it is updating.

`GET /indicators?days=1..30` answers from the last calculation; pass both `start_date=YYYY-MM-DD` and `end_date=YYYY-MM-DD` for a custom inclusive range of at most 3,660 days. Invalid, reversed, incomplete, future or unrepresentable ranges return HTTP 422. Responses carry `warming: true` while a new calculation runs. The calculation runs in a separate low-priority process, at most every ten minutes and only while someone looks at the page. The first one over 30 days can take a few minutes; the next ones take seconds.

Token usage is stored as cumulative rows, not timestamped individual calls. If a row crosses a period or day boundary, the tokens-per-card figure for that period is unavailable rather than attributing the entire row to one side.

| Figure | What it counts |
|---|---|
| Cards delivered | Finished cards that are not a question to you, archived since or not. `completed` also counts the questions. |
| Delivered without you | Deliveries that never waited on you and carry no comment of yours. |
| Tokens per delivered card | Every token of the period, chats and scheduled tasks included, divided by the deliveries. Not measured when other profiles exist and are not shared. |
| Cost per completed card | What the cards' runs would cost at the public API price, subscriptions included, averaged over every completed card. Not measured when other profiles exist and are not shared. |
| Requests without intervention | Your requests the agent handled without a question or an approval. |
| Approvals by hand | Approvals you gave. An approval that expired unanswered is counted apart. |
| Correction rate | Share of your follow-up messages that correct the agent. |
| Average parallelism | Mean number of agents at work, over the time when at least one works. |
| Blocked with nothing else running | Time a question or an approval stays open while no agent works. |
| Median relaunch delay | Time between the end of an answer and your next message on the same subject, up to four hours. |

**What it reads.** The Kanban boards, the Hermes projects and, read-only, the session store of the active profile, or of every profile with [`share_profiles: true`](configuration.md#profiles-private-by-default-shared-on-request): times, tokens, and the text of your messages, which is classified in memory as a new request, a follow-up or a correction. Nothing leaves the machine.

**What it stores**, in the profile's `plugin-data/pilotage/`: `indicators-<profile>.db` (results and the dates of each exchange, without its text) and `events-<profile>.db`; with shared profiles, `indicators.db` and `events.db` under the Hermes root. The latter is written by three hooks each time an agent asks you a question or an approval: date, session, kind, the rule that triggered and your choice. The question, the command and your answer are never stored.

Hermes keeps no history of questions and approvals, so these figures start when the plugin is enabled; the page says « measured since ». Enable the plugin in each profile whose questions should count. To bring in events recorded in the same tables by another tool: `python dashboard/pilotage_events.py import <events.db>`.

## Look, accessibility and errors

The page follows the Hermes app's theme (light or dark) and works down to a 390 px phone screen. On touch and narrow screens, interactive controls have touch targets at least 44 px wide and 44 px high, except the robots of the compact queue, which the enlarged queue shows at that size; no text is under 12 px, apart from the initials drawn on logos and robots, whose name is in the label and text meets AA contrast (4.5:1) in both themes: quieter text takes a theme text colour instead of opacity, and alert or accent text is mixed with the ink (`--red-text`, `--amber-text`). On a phone the figures board lays its five measures on two rows so each label shows in full. The owner's queue uses one name throughout. Card numbers stay searchable and copyable via the icon on each row; the number is also readable in the card sheet. Search results show the project and state, not the board or number. Its corners and pictograms come from the Hermes client, following Hermes v1's shape and icon set.

A failed read is distinguished from an empty result: the project objective offers a retry instead of suggesting that no objective exists, and connection failures are explained in the selected language. A slow objective read shows a quiet progress message after one second.

## Milestones

A milestone is what you choose to hand to your testers: a version tag, a changelog and the `stable` branch moved to it. It needs a project folder that is a Git repository with an `origin` remote, and a [`release.test`](configuration.md#milestone-tests) command in that repository; With testers is refused without them. For a site, publishing also puts the tagged version online: see [Sites](#sites).

Published notes render the same basic rich text as card bodies, with safe HTTP(S) links.

The milestone timeline shows up to four recent recorded versions and the default branch. The live version is marked in green; select a point to expand its change count and notes. Select an older recorded version to go back to it. The draft version picker and publication remain separate.

**Stages.** Every project starts in **Building**: nothing changes and nothing is sent to or fetched from `origin`. In **With testers**, the project page shows the milestone timeline and what you can do. Going back to Building closes the milestone in progress (undo brings it back); `stable`, tags and history stay as they are. The stage cannot change while a publication runs.

**Release notes language.** Next to the stage, **Release notes: Français | English | Deutsch** sets the language of the changelog for that project, applied at once. Without a choice it is `language` from `pilotage.yaml`; the list of things to try always stays in that language. The next card, including the one filed by **Not yet**, asks for it; a milestone already waiting is not rewritten, and publishing never translates: the text you read is the text published.

**Flow.**

1. **Prepare a milestone** pins the head of the default branch and files a card for your agent.
2. The agent submits a changelog and things to try with `hermes -p <profile> pilotage draft <project> --changelog-file <file> --try "…"`, adding `--commit <sha>` when the milestone moved to another commit and `--release-version <x.y.z>` when you want a number of your own.
3. Choose the draft version or an eligible existing `v` tag from origin. For another tag, the editable notes switch to commit subjects since the released version (or all reachable subjects if none): review and rewrite them for testers. Only tags on the drafted commit's history, containing the released version and carrying a matching manifest version and test command, are offered. The agent's suggested things to try apply only to its draft. Read and edit the notes, then **Publish**, or answer **Not yet** with what is missing: a new card takes your remark.
4. Publishing runs `release.test` on that exact commit, creates the tag `v<version>` (and the GitHub release when `origin` is on GitHub), then moves `stable`. A failed step leaves `stable` where it was, says which step failed and can be retried.

The version is read from `plugin.yaml`, `package.json`, `pyproject.toml`, `Cargo.toml` or `VERSION`. Without any of them, the first is `0.1.0` and each next one raises the middle number. A tag that already exists on another commit is never moved.

**Going back.** « Go back to <version> » adds a commit on `stable` with the previous version's files. History only moves forward, so testers get it as any other update; the default branch and data saved in between do not change.

**Urgent fix.** A milestone commit must be pushed to a branch of `origin` and contain the released version. To ship a fix without the unreleased work: branch from the released commit (not from `stable`, which may hold a « Back to » commit), fix, bump the version, push, then `pilotage draft <project> --commit <sha> …`. This works with no milestone prepared. After publishing, merge that branch into the default branch: until then, milestones from it are refused.

If `stable` is moved by hand, the next milestone must contain it, and going back is refused until then.

### Sites

For a site With testers, the public address only changes when you publish. A project counts as a site when its `pilotage.json` has a `site` address or a [`release.site`](configuration.md#sites) block, or when the repository holds a hosting file (`wrangler.*`, `vercel.json`, `netlify.toml`, `railway.*`, `fly.toml`, `firebase.json`, `render.yaml`). `"site": false` in `release` says it is not one.

**Connecting.** With testers is refused until everything below is true; the page lists what is missing.

1. `release.site` names the public address and its deploy command, the preview address and its command, and one database for each (or `false`).
2. No workflow triggered by a push deploys the site or applies its migrations. Pilotage reads `.github/workflows` only: a host that deploys by itself from the repository is caught by step 4.
3. `<public address>/version.txt` tells the commit online, and that commit already has a deploy command. It becomes the starting point you can go back to.
4. The preview shows a later commit of the default branch than the public address: the proof that the default branch moves one and not the other.

**Preview.** `hermes -p <profile> pilotage preview <project>` puts the head of the default branch on the preview address (`--commit <sha>` for another commit, `--folder <path>` before the project is With testers). Run it after each merge, by hand or from your CI. `pilotage draft` does it for the draft's commit. Selecting another tag does not change the preview; use `--commit <sha>` to preview that version before publishing. Site tags are offered only if their site configuration is complete. A database change therefore reaches the preview's database first, and the public one at publication.

**Publishing** adds two steps between the tag and `stable`: the deploy command runs in a fresh clone of the tagged commit, then Pilotage waits up to 5 minutes for the public address to answer and to show that commit. When a step fails, `stable` does not move and the page says which version is online.

**Going back** runs the previous version's own deploy command, checks the address, then moves `stable`. Migrations already applied and saved data stay: write migrations the previous version can live with.

**Changed outside Pilotage.** When the public address shows another version than the published one, or none, the page says so and offers to put the published version back online.

## Addresses

Pilotage's route keeps the open view in its hash query: `project`, `view`, `card`, `history` and `checkpoint` identify a project, list, card, history panel and checkpoint. `view=indicators&checkpoint=delivery|autonomy|flow|goals` opens a tab of the indicators. `queue=desks` opens the number of desks and `queue=large` the enlarged queue; the browser's Back closes them. The French names `projet`, `vue`, `carte`, `historique` and `point` still work; English takes precedence when both are present. Back and Forward restore those views. For a cold start use `https://<host>/?pilotage&project=<slug>`; a card can be linked as `https://<host>/?pilotage&project=<slug>&card=<board>~<task_id>`. Search and the request form remain temporary.

During indicator recalculation, known daily chart points and goal status remain visible; placeholders identify data still being loaded. Chart hover labels follow the inspected day, and Escape cancels an active drag. Every read, from the quick search to an attached image, shows a placeholder in the shape of what is loading; earlier content stays on screen when it is still valid. Loading placeholders carry accessible status labels and continue a slower animation when reduced motion is enabled.

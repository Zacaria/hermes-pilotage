# Features

Everything Pilotage shows and does, in detail. The [README](../README.md) gives the short tour.

## On the page

The page opens at once on the last figures kept in this browser's local storage for up to seven days, then refreshes them. Each block appears as soon as its own data arrives.

- **Waiting on you**: blocked cards that need your answer, one at a time, with reply, park and abandon. On wide screens, select any waiting card from the scrolling list beside the deck; the current card stays highlighted as you navigate. « See all » replaces the deck and list with all cards. Replies can include images, stored as card attachments. With the field empty, the send button reads « OK »: one click comments « OK » and unblocks the card; typing or attaching an image brings the arrow back.
  Every reply, including « OK », text, images and restart, can be undone for five seconds before sending (or sends immediately when leaving the page). Sending, sent and failed states stay visible while the rest of the page remains usable. Text and images return on undo or failure.
- **Drafts**: a reply, an abandon reason, a request, a new card or a post being edited keeps its text in the page's local storage while you type, so a reload, a Pilotage update or an app restart gives it back (the request panel and the new-card form reopen with it). The draft goes once sent, and after 14 days. Attached images are not kept.
- **Card sheet**: the editable description is expanded above the latest update and reply field; comments follow newest first. Sending a blocked-card reply closes the sheet immediately and shows the five-second undo toast; cancelling reopens the sheet with the reply restored. The update, description, result and comments read as fields: each `**Label:**` line (Next action, Outcome, Steps, Done when…) gets its own heading, numbered and dashed lines become lists. Copy the number from its chip at the right of the header, reassign, choose a model, open linked cards, upload attachments and download them all as one ZIP from the icon beside « Attachments »; an opened image zooms (wheel, pinch, double click, − / + buttons, keys − + 0) and pans by dragging; statuses carry coloured icons; blocked cards retain the reply-and-unblock composer.
- **Copy text**: every text in Pilotage (questions, delivery lines, history, card sheets) can be highlighted and copied, although the Hermes app makes its own interface unselectable.
- **Links**: a web address in a card text (questions, delivery lines, history, the card sheet's body and comments) is a link; it opens outside Hermes without opening the card.
- **Forge**: the queue as a factory built in a mountain cave, redrawn from the real boards every ten seconds while the page is visible. Each open card is an android wearing its project's logo or initials; eight looks tell the projects apart. Select an android to open its card.
  - Ready cards wait on the lower deck and the next six scheduled cards rest on the upper one, with « +N » for the later ones.
  - There is one workbench per real slot, spread over two decks, and one android per running card. Its gesture and its bench follow the worker's last tool call: writing, running a command, reading, browsing the web, delegating, thinking, or silent for more than 15 minutes.
  - Cards waiting on you stand on the cliff ledge, away from the other blocked ones. An answered card runs back to a workbench; a delivered card leaps out of the cave with its crate.
  - **Enlarge** opens the Forge over the page with every android, its project name where there is room, and 44 px targets; the compact view shows « +N » when a place is full. On a phone the decks are stacked.
  - **Desks** is Hermes's real limit. − and +, or a typed number from 1 to 64, write `kanban.max_in_progress` in Hermes's `config.yaml`, and `kanban.max_spawn` with it when that key already holds a positive number. The dispatcher reads the new limit at its next pass, without a restart; running cards are never stopped. « Undo » puts the previous values back for 8 seconds. The page says so when a limit per profile (`max_in_progress_per_profile`) keeps the desks from filling, or when launches are paused (`max_spawn: 0`). The control is hidden when Hermes's configuration is managed or locked.
  - **Forge details** unfolds queued cards and their reasons, silent agents and quota requeues. A warning icon marks ready cards with no assigned profile, even when another reason for waiting is displayed; its explanation is available to screen readers and on hover.
- **Pace**: deliveries per day, idea-to-delivery time, time cards wait on you, retry rate, with 14-day trends. An error icon opens details and retries the affected figures; retained figures may be stale. `GET /metrics` also gives `without_owner` / `without_owner_pct` (aliases `sans_toi` / `sans_toi_pct`): deliveries that never waited on you and carry no comment of yours.
- **Indicators**: Pace and autonomy share one row of eight figures on desktop, wrapping on phones; the Forge and the current question follow. On a phone the Forge comes first. The autonomy figures are delivered without you, requests handled without intervention, average parallelism and tokens per delivered card. The indicators page has four tabs, Delivery, Autonomy, Flow and Goals. Each tab gives its figures with the previous period of the same length, daily trend charts, a table by project and, folded, how each figure is calculated. A figure that cannot be measured says « not measured », never 0. See [Indicators](#indicators).
- **Projects**: one row per project with its in-progress, ready, blocked and delivered counts (1, 7, 14 or 30 days). A project without an image shows its initials on a patterned tile.
- **Since your last visit**: a line under the column title says what changed since you last looked (« Since your visit yesterday 18:40: 4 delivered, 2 waiting on you ») with **Mark all as seen**; each project shows a « +N » pill next to its name (cards delivered, blocked or created since then) and **Only what changed** filters the column. The visit time is kept in the page's local storage, never on the server; it moves forward after 60 s on the page or when you leave it, not when you open it.
- **New thread**: in the Hermes app, a project's page opens a new Hermes session in the project's main folder, so it is filed under that project in the sidebar.
- **Project page**: the objective on top (the measurable line of the `## Objective`/`## Objectif` section of the main folder's README, or « Objective to be defined » when that section has no figure), the project's 5 most recent Hermes threads (in the Hermes app only; a click opens one), and **New card**: a title and a text create a `triage` card on the project's board, linked to the project (the requests board when the project has none). Nothing is assigned or started.
- **Project image**: select the image beside the project title to choose, change or remove it, including on parked projects. PNG, JPEG, GIF, WebP and SVG files up to 10 MB are resized to 128 px on the device before sending. The image is stored in Hermes' own projects database. Changes can be undone for eight seconds.
- **Progressive disclosure**: project checkpoints are keyboard-navigable tabs, initially selecting the first missing checkpoint. The triage view groups repeated title prefixes and expands one card at a time; the first ungrouped card opens initially. Figure definitions are folded under « How it is calculated »; a board with no measured figures shows a sentence instead of an empty table.
- **Quick search**: ⌥⌘K (Ctrl+Alt+K on Linux), the **Search** button at the top of the column, or « Pilotage: search a project or a card » in the Hermes ⌘K palette (⌘K itself belongs to that palette). A few letters find a project or a card of any board by its title, or a card by its number `t_…`; ↑ ↓ choose, Enter opens the project page or the card, Escape closes. On a project page it also offers that project's **New thread** and **New card**. The search runs on the API (20 results at most) and reads only card titles and numbers, never their text. The shortcut can be changed in the Hermes Shortcuts panel.
- **Latest news and History**: what shipped today and yesterday, and a side panel going back one day at a time, filtered by one or several projects.
- **Optional modules**, off by default: a request form that files cards, a product board (analytics, feedback, uptime, security headers) and a Buffer communications planner.

## Models used on cards

Each card lists the models observed across all its runs, sorted by response count. One turn is one model response. The card sheet also shows each run and the reasoning efforts observed. The plugin reads each run's worker session from its profile's session store, excluding auxiliary usage and subagent sessions. For routed calls it reads configured JSONL receipts; calls without matching completed receipts are unmeasured, and route names are never presented as models. Missing data is shown as not measured. See [router settings](configuration.md#model-router).

## Indicators

The `daily` series covers local calendar days, oldest first: at least 14 days, or the selected period if longer. Today is partial. Charts leave gaps for unmeasured days, distinguish measured zeroes, and show configured goals as dashed lines. Token usage is counted on the day it was first seen.

Choose a preset or enter inclusive **From** and **to** dates and select **Apply**; dates must be ordered and cannot extend past today in the configured timezone. Drag horizontally across a chart with a mouse or finger to select the days at either end (in either direction); a vertical touch scrolls the page. A click or tap inspects a day without changing the period; arrow keys, Home and End inspect chart days too. **Undo** restores the preceding custom selection or preset; choosing a preset clears that undo history. The `start_date` and `end_date` URL parameters preserve a custom selection for sharing, reload, and browser Back/Forward. Data can take time to recalculate; the page indicates when it is updating.

`GET /indicators?days=1..30` answers from the last calculation; pass both `start_date=YYYY-MM-DD` and `end_date=YYYY-MM-DD` for a custom inclusive range of at most 3,660 days. Invalid, reversed, incomplete, future or unrepresentable ranges return HTTP 422. Responses carry `warming: true` while a new calculation runs. The calculation runs in a separate low-priority process, at most every ten minutes and only while someone looks at the page. The first one over 30 days can take a few minutes; the next ones take seconds.

Token usage is stored as cumulative rows, not timestamped individual calls. If a row crosses a period or day boundary, the tokens-per-card figure for that period is unavailable rather than attributing the entire row to one side.

| Figure | What it counts |
|---|---|
| Cards delivered | Finished cards that are not a question to you, archived since or not. `completed` also counts the questions. |
| Delivered without you | Deliveries that never waited on you and carry no comment of yours. |
| Tokens per delivered card | Every token of the period, chats and scheduled tasks included, divided by the deliveries. |
| Cost per completed card | What the cards' runs would cost at the public API price, subscriptions included, averaged over every completed card. |
| Requests without intervention | Your requests the agent handled without a question or an approval. |
| Approvals by hand | Approvals you gave. An approval that expired unanswered is counted apart. |
| Correction rate | Share of your follow-up messages that correct the agent. |
| Average parallelism | Mean number of agents at work, over the time when at least one works. |
| Blocked with nothing else running | Time a question or an approval stays open while no agent works. |
| Median relaunch delay | Time between the end of an answer and your next message on the same subject, up to four hours. |

**What it reads.** The Kanban boards, the Hermes projects and, read-only, the session store of every profile of this installation: times, tokens, and the text of your messages, which is classified in memory as a new request, a follow-up or a correction. Nothing leaves the machine.

**What it stores**, under `<Hermes root>/pilotage/`: `indicators.db` (results and the dates of each exchange, without its text) and `events.db`. The latter is written by three hooks each time an agent asks you a question or an approval: date, session, kind, the rule that triggered and your choice. The question, the command and your answer are never stored.

Hermes keeps no history of questions and approvals, so these figures start when the plugin is enabled; the page says « measured since ». Enable the plugin in each profile whose questions should count. To bring in events recorded in the same tables by another tool: `python dashboard/pilotage_events.py import <events.db>`.

## Look, accessibility and errors

The page follows the Hermes app's theme (light or dark) and works down to a 390 px phone screen. On touch and narrow screens, interactive controls have touch targets at least 44 px wide and 44 px high, except the robots of the compact queue, which the enlarged queue shows at that size; no text is under 12 px, apart from the initials drawn on logos and robots, whose name is in the label and text meets AA contrast (4.5:1) in both themes: quieter text takes a theme text colour instead of opacity, and alert or accent text is mixed with the ink (`--red-text`, `--amber-text`). On a phone the figures board lays its five measures on two rows so each label shows in full. The owner's queue uses one name throughout. Card numbers stay searchable and copyable via the icon on each row; the number is also readable in the card sheet. Search results show the project and state, not the board or number. Its corners and pictograms come from the Hermes client, following Hermes v1's shape and icon set.

A failed read is distinguished from an empty result: the project objective offers a retry instead of suggesting that no objective exists, and connection failures are explained in the selected language. A slow objective read shows a quiet progress message after one second.

## Addresses

Pilotage's route keeps the open view in its hash query: `project`, `view`, `card`, `history` and `checkpoint` identify a project, list, card, history panel and checkpoint. `view=indicators&checkpoint=delivery|autonomy|flow|goals` opens a tab of the indicators. The French names `projet`, `vue`, `carte`, `historique` and `point` still work; English takes precedence when both are present. Back and Forward restore those views. For a cold start use `https://<host>/?pilotage&project=<slug>`; a card can be linked as `https://<host>/?pilotage&project=<slug>&card=<board>~<task_id>`. Search and the request form remain temporary.

During indicator recalculation, known daily chart points and goal status remain visible; placeholders identify data still being loaded. Chart hover labels follow the inspected day, and Escape cancels an active drag. Loading placeholders carry accessible status labels and continue a slower animation when reduced motion is enabled.

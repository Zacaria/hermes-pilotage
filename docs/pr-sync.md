# PR sync: ready pull requests go to a Hermes review

`pr_sync.py` turns every open, ready (non-draft) pull request of one GitHub owner into a review card for Hermes (`default`). Hermes reads the diff, merges a clean PR, comments an unclean one, and opens one « Waiting on you » question only when the owner must decide. A code PR never lands in « Waiting on you » by itself. The sync calls no model: `gh` for GitHub, the Hermes Kanban library for cards. It only makes outbound calls; nothing reaches the host from outside.

Off by default. Run it every 5–10 minutes as a no-agent cron job once you have checked a dry run:

```sh
python "$HERMES_HOME/plugins/pilotage/pr_sync.py" --dry-run      # prints the plan, writes nothing
printf '#!/bin/sh\nexec python3 "$HERMES_HOME/plugins/pilotage/pr_sync.py"\n' > "$HERMES_HOME/scripts/pilotage-pr-sync.sh"
chmod +x "$HERMES_HOME/scripts/pilotage-pr-sync.sh"
hermes cron create "every 10m" --no-agent --script pilotage-pr-sync.sh
```

Cron scripts must live in `$HERMES_HOME/scripts/` (a symlink pointing outside is refused), hence the wrapper. Use the Python that has `hermes_cli` and `yaml` (the Hermes venv) when `python3` does not.

## Settings

```yaml
pr_sync:
  enabled: false
  owner: null                       # GitHub user or organisation whose PRs are synced (required)
  max_age_days: 14                  # PRs updated in the last N days; PR_SYNC_MAX_AGE_DAYS overrides
  board: personal-projects          # board for PRs whose repository matches no project
  deny_repos: [vm-backup-*]         # glob on the repository name: never read beyond the search line, never touched
  deny_authors: [dependabot[bot], renovate[bot]]   # any author GitHub marks as a bot is skipped too
  agora_repo: null                  # owner/repo of the agents bus; null = no wake-up issue
  agents: {}                        # repository name -> agent label for change requests (default: ari)
  author: pr-sync                   # comment author for the sync's own notes
```

`--dry-run` works with `enabled: false`; `--owner <login>` stands in for a missing `owner`.

## One review card per pull request

- **Scope**: `gh search prs --owner <owner> --state open --draft=false --archived=false --updated >=<today − max_age_days>`. Results from a denied repository or author are dropped at once and never printed.
- **Key**: idempotency key `gh-pr:<owner>/<repo>#<number>`, so a run never creates a second card for the same PR.
- **Board**: the board of the native project whose folder's `origin` remote is that repository (`git remote get-url origin`, SSH or HTTPS form), else `board`. The card itself has no project and a scratch workspace: a reviewer reads the PR through `gh`, a worktree of the repository would only be created and discarded.
- **Card**: assignee `default`, status `ready`. Title `[PR <repo>#<number>] <PR title>`. The body tells the reviewer to read the diff (`gh pr view`, `gh pr diff`), re-read CI and mergeability live, then:
  1. clean (CI green or none, mergeable, nothing for the owner to decide): `gh pr merge --squash --match-head-commit <head read now>` and complete the card;
  2. not clean (red CI, conflict, defect): comment on the PR what to fix, do not merge, complete the card;
  3. the owner must decide (functional choice, visual rendering, production restart): create one `needs_input` card, key `gh-pr-ask:<owner>/<repo>#<number>`, with one question. That card is what reaches « Waiting on you ».
- **New commit**: the body ends with `Head: <sha>`. When a completed review card's PR is still open on another head, the old card is archived and a new review card is created.
- **Downward sync**: a tracked PR that leaves the search (merged, closed, back to draft, repository archived) is read once; if it is no longer open and ready, its card gets a note and is archived, unless a worker is running on it. A PR that is open and ready but older than `max_age_days` keeps its card.

## Cards of the previous design

Before review cards, the sync created cards with no assignee, blocked on the owner. On each run:

- such a card with no comment from the owner is archived with a note; the PR gets a review card instead;
- such a card the owner has answered is kept and its answer still carried out, as in the table below. Cards with the `default` assignee never go through this table: the owner's flow cannot merge or comment on a PR behind the reviewer's back.

| Owner action in Pilotage | Card state seen | Effect |
| --- | --- | --- |
| One-click OK, or a reply `ok`, `merge`, `lgtm`, `oui`, `yes` | `ready` after a `blocked` | Reads checks and mergeability. All checks passed (or none configured) and mergeable: `gh pr merge --squash --match-head-commit <head read>`, a note on the card, card `done`. Otherwise no merge: back to `blocked`/`needs_input`, the reason names the failing or running checks, the conflict or GitHub's refusal. |
| Any other text | `ready` after a `blocked` | The text goes on the PR as a comment. When `agora_repo` is set, an issue is opened there to wake the agent: labels `to:<agent>`, `from:hermes`, `status:queued`, `kind:task`, assigned to the owner as the doorbell (not for `to:hermes`, which the Hermes poller picks up). The card is parked (`scheduled`) and comes back to « Waiting on you » when the PR gets a new commit. |
| Abandon with a reason | `archived` after an owner comment | Closes the PR with the reason as its closing comment. |
| Resume a parked card | `ready` after a `scheduled` | Back to `blocked` with the current CI state; nothing on GitHub. |
| Park | `scheduled` | Left alone until resumed, or archived if the PR closes. |

Agent for a change request: `hermes` when the PR branch carries a Kanban card number (`t_` + 8 hex digits), else `agents[<repo>]`, else `ari`.

The card's block-loop counter is reset before each re-block: every answer is a fresh decision, and two « OK » on a red CI must not send the card to triage.

## State

`<data_dir>/pr-sync.json` (mode 0600, `data_dir` = `communications.data_dir` or `$HERMES_HOME/pilotage`): the PRs the owner abandoned (never re-carded, close retried until it succeeds) and the head commit of each PR awaiting a change (cards of the previous design). A lock file keeps two runs from overlapping. `--dry-run` writes neither.

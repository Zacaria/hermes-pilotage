# Agents bus bridge: card updates on linked issues

`agora_bridge.py` reads all Kanban boards and groups owner replies and completed cards into one comment per linked agents bus issue. It never writes to the Kanban and calls no model. It is off by default.

Review a dry run before enabling it, then schedule a no-agent cron job:

```sh
python "$HERMES_HOME/plugins/pilotage/agora_bridge.py" --dry-run --repo Example/agora
mkdir -p "$HERMES_HOME/scripts"
printf '#!/bin/sh\nexec python3 "$HERMES_HOME/plugins/pilotage/agora_bridge.py"\n' > "$HERMES_HOME/scripts/pilotage-agora-bridge.sh"
chmod +x "$HERMES_HOME/scripts/pilotage-agora-bridge.sh"
hermes cron create "every 10m" --no-agent --script pilotage-agora-bridge.sh
```

Cron scripts must live in `$HERMES_HOME/scripts/`; use the Hermes venv Python if `python3` cannot import `hermes_cli` and `yaml`.

## Settings

```yaml
agora_bridge:
  enabled: false
  repo: null       # owner/repo, required when running; --repo overrides
  agent: ari       # recipient label on completion
  doorbell: null   # GitHub login to remove and re-add after a comment
  max_quote: 400   # maximum characters in each sanitized quote or summary
```

`owner.name` and `owner.authors` identify owner comments (case-insensitive). `language: fr` selects French; otherwise messages are English. `--dry-run` works while disabled, makes only GitHub reads, and writes no state. `--since EPOCH` overrides the start time.

## Cards and transitions

An idempotency key containing `agora:N` takes precedence. Otherwise, title and body are searched for `owner/repo#N` or `repo#N`, case-insensitively; multiple different numbers are ambiguous and skipped. Owner comments and completed cards at or after the start time become transitions. Replies and the first sentence of the latest run summary (or card result) are sanitized and truncated. GitHub issue, pull and commit links are collected separately from the original summary, result and latest run metadata.

Each comment ends with a marker listing its transition keys: existing markers prevent reposting after local state loss. A non-bridge `**Hermes → <Agent>**` handback (agent name capitalized, e.g. `**Hermes → Ari**`) at or after the latest run start covers that card's completion without a comment or label change. After a posted completion, labels move to `to:<agent>,status:done` only when no live card on any board references the same issue. Reply-only batches never change labels. A configured doorbell is removed and re-added after a posted comment.

## State and recovery

`<data_dir>/agora-bridge.json` (mode 0600; `communications.data_dir` or `$HERMES_HOME/pilotage`) records the start time, posted transition keys and pending label/doorbell retries. A lock prevents overlapping runs; effects are logged to `agora-bridge.log` without comment bodies. On the first run without `--since`, the bridge saves a baseline at the current time and posts no history. A failed comment is retried; a failed label or doorbell step is retried without reposting the comment. The remote marker protects against replay after state loss, but an interrupted request with an unknown GitHub outcome is reconciled on the next read.

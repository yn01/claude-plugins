---
description: List the questions duet-proxy's hook answered for you, show one in detail, or mark them reviewed
argument-hint: "[all | N | ok]"
allowed-tools: Bash
---
# /duet-proxy:review

On screen a hook answer looks like your own ("User answered Claude's questions"), so this list from the journal is the only record of what the hook answered.

Arguments: `$ARGUMENTS`

- No argument: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/review.mjs"` and show its output as is.
- `all`: run it with `--all`.
- A number N: run it with `--show N` and show the details.
- `ok`: run it with `--ok` and report how many were marked reviewed.

Show the script output verbatim in a code block. Do not change, summarize or re-judge the answers. If the user disagrees with an answer, suggest editing the rule with `/duet-proxy:rules`.

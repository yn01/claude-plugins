---
description: Check duet-proxy's setup — Claude Code version, rule files, judge backend, away mode, journal — and optionally probe the judge once
argument-hint: "[probe]"
allowed-tools: Bash
---
# /duet-proxy:doctor

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/doctor.mjs" "${CLAUDE_PROJECT_DIR:-$PWD}"`; when `$ARGUMENTS` contains `probe`, add `--probe` (one judge call, a few seconds, a fraction of a cent).

Show the output in a code block, then explain only the lines that need action:

| Line | Meaning |
|---|---|
| `claude … needs 2.1.345 or later` | Duet cannot reach sessions of older Claude Code. Update Claude Code. |
| `claude NOT FOUND` | The judge runs `claude -p`; put `claude` on PATH for hooks. |
| `user rules none` and `project rules none` | Every question goes to you. Create a file with `/duet-proxy:rules init project`. |
| `probe FAILED: timeout` | The judge took longer than the timeout; questions then go to you. Raise `timeoutMs` in `<data dir>/config.json`. |
| `probe FAILED: child_failed` | `claude -p` could not run; check that you are signed in, or that `ANTHROPIC_API_KEY` is valid. |

# dispatch-meter

A live meter for [jev-dispatch](../jev-dispatch). It shows, inside the Claude Code UI, how jev-dispatch judged each prompt and each subagent launch of the current session. It is a **mod**: a plugin whose hooks are functions running inside Claude Code (not command hooks), so it needs a Claude Code build with the function-hooks API. It never blocks or changes a prompt or a tool call, and it writes nothing.

It only reads the journal jev-dispatch already writes, so install jev-dispatch too. Without it (or with no journal yet) the meter stays quiet: no band, no toast, no error.

```
/plugin install dispatch-meter
```

## What you see

| Where | What |
|---|---|
| Band above the prompt | The latest prompt decision of this session: `◆ deep · implement · difficulty ▆ 2.9 · consult(heavier)   ▁▃▂▆▅  L3 S5 D2`. Tier glyph and name (`◦` light, `●` standard, `◆` deep), task kind, difficulty, action and reason, a sparkline of the last 12 judged prompts, and the session tally per tier. A prompt with no tier shows a dim `– unclear`. Nothing is shown until the session has a row. |
| `/dispatch` | Opens a pane, "Dispatch meter": the session's prompt and subagent decisions, newest first, with a header of tallies, the jev-dispatch modes and a short mood phrase (`cruising`, `steady climb`, `heavy lifting`, `deep streak ×3`). The pane is not opened by itself. |
| Toast | When a new subagent launch was routed (`jev-dispatch routed a subagent sonnet → haiku (lighter)`) or a new prompt got a `delegate` or `consult` recommendation. Rows already in the journal when the session starts raise none. |
| Status line | `jev: deep`, the tier of the latest judged prompt. |
| Under an Agent tool row | One dim line with that launch's decision: `↳ jev: routed sonnet → haiku (lighter, difficulty 0.4)`, `kept`, or `not targeted`. |

## How it works

The session id comes from `$.session.id()`. The mod reads `~/.claude/plugins/data/jev-dispatch-*/journal.jsonl` (the newest one, falling back to `~/.claude/jev-dispatch/`) through `$.fs`, keeps this session's rows (at most 200, in `$.state`), and refreshes on `turn.complete`, after `prompt.submit`, and after an `Agent` tool call returns. Machine-made `skip:system_message` rows (subagent hand-backs) are left out.

The journal has no `tool_use_id`, so a decision line under an Agent row is shown only when it is certain: the row has the call's description and subagent type, was written while the call was starting, and no other call could own it. Identical calls launched at the same moment get no line rather than a guess.

## Limitations

- Only the last ~400 KB of the journal is parsed, and a journal over 4 MiB cannot be read by `$.fs` at all; the meter then keeps what it has.
- The band can lag one prompt: jev-dispatch writes its row from its own hook, and the next `turn.complete` always catches up.
- A decision line appears under an Agent row once the call returns, not while it runs.

## Tests

```
claude plugin test plugins/dispatch-meter
```

## Changelog

### v0.1.0 — 2026-11-13

Initial release. Band above the prompt, `/dispatch` pane, toasts, status line, and a decision line under Agent tool rows.

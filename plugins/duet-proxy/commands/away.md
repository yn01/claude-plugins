---
description: Turn duet-proxy's away mode on or off — while on, questions no rule answers go to Claude Duet as question blocks in every session
argument-hint: "[on | off | status]"
allowed-tools: Bash
---
# /duet-proxy:away

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/away.mjs" $ARGUMENTS` (no argument shows the status) and report its one-line output.

While away mode is on, a question that no rule answers is not left waiting in the terminal: Claude writes a question block as the last text of its turn and stops, so Claude Duet can show it to you as a one-tap card. Duet notices turn ends quickly only in sessions it has messaged; in other sessions it sees the block on its next check. Turn it off when you are back.

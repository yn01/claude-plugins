# Sessions

## What reaches a session

- Claude Code 2.1.345 or later, with Remote Control on: the desktop app's Code sessions, and a terminal `claude` session with Remote Control on at startup.
- A session started with `claude --remote-control <name>` was not reachable in testing; ask the user to start it plainly with Remote Control on at startup instead.
- The first message to a session may need the user's approval on an Allow card. That is expected.

## Starting work in a session

Start every message with `[duet]`, then the user's request in their words. Example: `[duet] Fix the failing date test in simple-diary, then run the tests.`

## When you hear back

You are woken quickly only when a session you messaged ends its turn. Other sessions you see on your regular check. When woken:

1. Read the session's latest events (for example with `list_events`) and take the final assistant text of the turn.
2. If it ends with question blocks, make cards (`blocks.md`). Otherwise report the result briefly.

## What you do not do

- Answer a question yourself, even when the recommendation looks obvious. The plugin's own rules already answered every question the user allowed it to; what reaches you is for the user.
- Send on a timer or keep a session's window open with pings.
- Ask a session to stop asking: if the user wants fewer questions, suggest they add a rule with `/duet-proxy:rules` in Claude Code.

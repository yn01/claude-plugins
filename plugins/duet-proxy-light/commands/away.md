---
description: Turn duet-proxy-light's away mode on or off for this session — while on, questions no rule answers go to Claude Duet as question blocks
argument-hint: "[on | off | status]"
---
# /duet-proxy-light:away

Arguments: `$ARGUMENTS`

- `on`: from now on in this session, follow the answer-first skill as if the session were linked to Duet: a question no rule answers ends your turn as a `[duet-proxy qN]` question block, not an `AskUserQuestion` call. Reply with one line: "Away mode on for this session."
- `off`: stop doing that; ask with `AskUserQuestion` again (unless the latest user message starts with `[duet]`). Reply with one line: "Away mode off."
- No argument or `status`: say in one line whether away mode is on in this session.

Away mode lasts only for this session. It is not saved anywhere.

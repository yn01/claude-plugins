---
description: Show duet-proxy's rule files (project and user), or create a starter file to edit
argument-hint: "[init project | init user]"
allowed-tools: Bash, Read, Edit
---
# /duet-proxy:rules

The hook answers a question only when one of your plain-language rules fits it. Rules live in two files, both optional, both applied; when either sends a question to you, or they give different answers, the question comes to you.

- Project: `.duet-proxy/rules.md` in the project root
- User (every project): `~/.claude/duet-proxy/rules.md`

Arguments: `$ARGUMENTS`

- No argument: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/rules.mjs" "${CLAUDE_PROJECT_DIR:-$PWD}"` and show the output.
- `init project` or `init user`: run the same script with `--init project` or `--init user`, then show the file.

If the user then asks to change a rule, edit the file in their words. Keep each rule a heading plus one or two sentences that say when it applies and which option to pick. Do not add rules the user did not ask for.

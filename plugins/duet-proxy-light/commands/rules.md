---
description: Show duet-proxy-light's rule files (project and user), or create a starter file to edit
argument-hint: "[init project | init user]"
allowed-tools: Read, Glob
---
# /duet-proxy-light:rules

Rules live in two files, both optional, both applied. They use the same format and places as the duet-proxy plugin, so you can move between the two plugins.

- Project: `.duet-proxy/rules.md` in the folder the session started in
- User (every project): `~/.claude/duet-proxy/rules.md`

Arguments: `$ARGUMENTS`

- No argument: read both files and show them, each under its path. Show "(no file)" for a missing one.
- `init project` or `init user`: if the file exists, say so and do not change it. Else create it with the starter text below (the user approves the write), then show it.

Starter text:

```markdown
# Questions Claude may answer from these rules

## Phase done
When the question asks whether to go on to the next task or phase, choose "Yes".

## Recommended option
When one option is marked "(Recommended)" and the question says the change stays on this machine, choose that option.

# Always ask me
- Estimates, deadlines, prices
- Anything that publishes, sends, merges or deploys
```

If the user then asks to change a rule, edit the file in their words. Keep each rule a heading plus one sentence in this shape: When the question asks <what the question text shows>, choose "<option label>". Use only conditions the question and its options can show. Do not add rules the user did not ask for.

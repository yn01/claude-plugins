# duet-proxy-light

Answer-first for Claude Code questions, in Markdown only. Before Claude asks you something with `AskUserQuestion`, it checks **your own plain-language rules**. If a rule gives one of the offered options, Claude goes on with that answer and does not ask. Questions no rule answers come to you as usual, or, when you are working through **Claude Duet**, as a card with a recommendation.

duet-proxy-light is the light edition of **[duet-proxy](https://github.com/yn01/claude-plugins/tree/main/plugins/duet-proxy)**, which is the original. duet-proxy does the same work with hooks and scripts, so its checks run in code. duet-proxy-light has no hooks, no scripts and no MCP server: only a skill and commands, so Claude itself follows the instructions. Both use the same rule files, so you can move between them.

```
/plugin install duet-proxy-light --marketplace yn01/claude-plugins
```

## What happens to a question

```
Claude is about to call AskUserQuestion
  │
  ├─ guardrail: cannot be undone / secret / leaves the machine     ──▶ to you
  ├─ no rule files                                                  ──▶ to you
  ├─ Claude reads your rules: does one give an offered option?
  │    yes, for every question of the call                          ──▶ answered; Claude carries on
  │    no, for any one question                                     ──▶ to you
  ▼
"to you"
  ├─ latest message starts with [duet], or away mode on             ──▶ Claude writes a question block
  │                                                                     and ends its turn; Duet shows a card
  └─ otherwise                                                      ──▶ AskUserQuestion, as usual
```

- **Only an offered option.** Claude answers only with one of the question's own option labels.
- **All or nothing.** If one question of a call is not answered, Claude asks all of them.
- **Ask before what cannot be undone.** After an answer from your rules, and until your next message, Claude asks you before `git push`, `rm -r`, `git reset --hard`, publishing, deploying, writing a secrets file or writing outside the project.
- **A visible record.** Each answer from your rules shows as one line in Claude's reply:

  ```
  duet-proxy-light answered from your rules: rule "Phase done" (project): Shall I go on to the next task? → Yes
  ```

## Rules

Write rules in your own words. Two files, both optional, both applied. They are the same files that duet-proxy uses:

| File | Scope |
|---|---|
| `.duet-proxy/rules.md` in the folder the session starts in | This project |
| `~/.claude/duet-proxy/rules.md` | Every project |

**The stricter result wins.** If either file sends a question to you, or the two files give different answers, the question comes to you.

`/duet-proxy-light:rules init project` creates a starter file. An example:

```markdown
# Questions Claude may answer from these rules

## Phase done
When the question asks whether to go on to the next task or phase, choose "Yes".

## Test runner
When the question asks which test runner to use, choose "node:test".

# Always ask me
- Estimates, deadlines, prices
- Anything that publishes, sends, merges or deploys
```

Tips:

- One heading per rule, then one sentence in this shape: **When the question asks** <what the question text shows>, **choose** "<option label>".
- Use only conditions the question and its options can show. A condition Claude can only check from your code, files or git state makes the rule not fit, so the question comes to you.
- A list under a heading such as "Always ask me" sends matching questions to you.

## Working with Claude Duet

1. **Link.** Start every message from Duet with `[duet]`; the Duet skill does this. When the latest message starts with `[duet]`, Claude treats the session as linked. A message you type without the tag means you are at the terminal.
2. **Question block.** In a linked session, a question no rule answers ends Claude's turn as a block like this:

   ```
   [duet-proxy q3] Which wording for the login screen, A or B?
   A is short, B explains more.
   Recommended: A, same length as the existing screens.
   Options: A (recommended) / B
   Type: choose an option / Outside effect: none
   ```

3. **Card.** Duet reads the block and shows you a card with the recommendation first. Your tap goes back to the session as `[duet] q3: A`. Duet never answers for you.

Duet asks you to allow each message it sends to a session, so an answer takes two taps: the option on the card, then **Allow** on Duet's send card.

**The Duet skill.** Duet reads skills from your claude.ai account, not Claude Code plugins. Zip the folder `duet-skill/duet-proxy/` (`SKILL.md` plus `references/`) and upload it in claude.ai under **Plugins → Add → Upload plugin**. It is the same skill as duet-proxy's.

**Away mode.** `/duet-proxy-light:away on` sends unanswered questions to Duet as blocks in this session, linked or not, for when you leave the terminal. `/duet-proxy-light:away off` when you are back. Away mode lasts for the current session only.

## Commands

| Command | What it does |
|---|---|
| `/duet-proxy-light:rules` | Shows both rule files. `init project` / `init user` creates a starter file. |
| `/duet-proxy-light:away` | `on`, `off` or `status` for away mode in this session. |
| `/duet-proxy-light:review` | Lists the questions Claude answered from your rules in this session. |

## How reliable it is

duet-proxy-light is a set of instructions. Claude Code does not enforce them; they work as well as Claude follows them.

- The skill is used when Claude sees that it is about to ask a question. Claude can miss it, most often in long sessions. To make it more likely, add a line to your own `CLAUDE.md`, for example: "Before you call AskUserQuestion, follow the duet-proxy-light answer-first skill."
- Claude Code can ask you to allow the skill (`Skill(duet-proxy-light:answer-first)`) before it runs. Allow it once for the session or add it to your permission settings.
- Claude itself decides whether a rule fits, not a separate small model as in duet-proxy.
- The check before actions that cannot be undone is an instruction too. Keep your own permission settings for those actions; this plugin never relaxes them.
- There is no journal file. The record is the "answered from your rules" lines in each session, and `/duet-proxy-light:review` covers only the current session.

For checks that run in code, a journal and a safety net that does not depend on Claude, use [duet-proxy](https://github.com/yn01/claude-plugins/tree/main/plugins/duet-proxy).

## Data sent

duet-proxy-light sends nothing anywhere by itself. It has no code, no network access and no MCP server. Claude reads your rule files as part of your normal Claude Code session, so they go to Anthropic the same way as any other file Claude reads. Question blocks reach Duet through your own Claude Code session (Remote Control), not through the plugin.

## Requirements

- Claude Code with skills and `AskUserQuestion`.
- Claude Duet and the Duet skill only for the Duet part. Rules and the guardrail work in any Claude Code session.
- For Duet: Remote Control on for sessions Duet should reach.

## Changelog

### v0.1.0

- First release: the answer-first skill (guardrail, rule files shared with duet-proxy, stricter wins, only an offered option, ask before what cannot be undone after an answer from the rules), question blocks for Duet when the latest message starts with `[duet]` or away mode is on, `rules`, `away` and `review` commands, and the Duet skill.

# duet-proxy

Answer-first for Claude Code questions. When Claude asks you something with `AskUserQuestion`, a hook answers it before you see it, if one of **your own plain-language rules** fits. Questions no rule answers come to you as usual, or, when you are working through **Claude Duet**, as a card with a recommendation.

The aim is less of your time on routine questions, with your judgement still on every decision that matters: questions that cannot be taken back, involve secrets or leave your machine never get an automatic answer, and every automatic answer is recorded for you to review.

![duet-proxy overview](https://raw.githubusercontent.com/yn01/claude-plugins/main/assets/duet-proxy/overview.png)

```
/plugin install duet-proxy --marketplace yn01/claude-plugins
```

## Light edition

**[duet-proxy-light](https://github.com/yn01/claude-plugins/tree/main/plugins/duet-proxy-light)** is a Markdown-only edition, listed in Anthropic's plugin directory. Install it from its [directory page](https://claude.ai/customize/plugins/id/7aebe0cd-b14c-4d10-abd3-5a798f481411%40anthropic-plugin-directory), or in Claude Code:

```
/plugin install duet-proxy-light@anthropic-plugin-directory
```

| | duet-proxy | duet-proxy-light |
|---|---|---|
| Made of | Hooks and scripts | One skill and commands, Markdown only |
| Who checks your rules | A hook, on every `AskUserQuestion` call | Claude, by following the skill's instructions, so it is less strict |
| Guardrail and safety net | In code | Instructions to Claude |
| Record of automatic answers | Journal on disk, across sessions | A line in the session, no journal |
| Where to get it | This marketplace | Anthropic's plugin directory or this marketplace |

Both read the same rule files, so you can move between them without rewriting your rules. Use one at a time.

## What happens to a question

```
AskUserQuestion
  │
  ├─ guardrail (code): irreversible / secret / leaves the machine  ──▶ to you
  ├─ no rule files                                                  ──▶ to you
  ├─ judge: does one of your rules answer it? (a small model)
  │    yes, with one of the offered options, for every question     ──▶ answered; Claude carries on
  │    no, for any one question, or the judge failed / timed out    ──▶ to you
  ▼
"to you"
  ├─ session linked to Claude Duet, or away mode on                 ──▶ Claude writes a question block
  │                                                                     and ends its turn; Duet shows a card
  └─ otherwise                                                      ──▶ the terminal asks, as today
```

- **Only an offered option.** The hook only ever answers with one of the question's own option labels. If the judge returns anything else, the question goes to you.
- **All or nothing.** If one question of a call cannot be answered, the whole call goes to you.
- **A safety net after an automatic answer.** Until you next send a prompt, a `Bash`, `Write` or `Edit` call that cannot be taken back (`git push`, `rm -rf`, `git reset --hard`, publishing, deploying, writing a secrets file or outside the project, …) asks for your approval even if your permission settings would allow it. This hook only ever adds a question; it never approves anything.
- **Fail-safe.** Any error, a missing `claude` binary, or a judge slower than the timeout (20 s) sends the question to you.

In the terminal an automatic answer shows as one line:

```
duet-proxy answered from your rules: rule "Phase done": Shall I go on to the next task? → Yes (see /duet-proxy:review)
```

Claude Code itself shows it as "User answered Claude's questions", the same as your own answer. That is why every answer is journaled and `/duet-proxy:review` exists.

## Rules

Write rules in your own words. Two files, both optional, both applied:

| File | Scope |
|---|---|
| `.duet-proxy/rules.md` in the project | This project |
| `~/.claude/duet-proxy/rules.md` | Every project |

**The stricter result wins.** Each file is judged on its own. If either file sends a question to you, or the two files give different answers, the question comes to you.

`/duet-proxy:rules init project` creates a starter file. An example:

```markdown
# Questions the hook may answer

## Phase done
When the question asks whether to go on to the next task or phase, choose "Yes".

## Recommended option
When one option is marked "(Recommended)" and the question says the change
stays on this machine, choose that option.

## Test runner
When the question asks which test runner to use, choose "node:test".

# Always ask me
- Estimates, deadlines, prices
- Anything that publishes, sends, merges or deploys
- Changes to the database schema
```

Tips:

- One heading per rule, then one sentence in this shape: **When the question asks** <what the question text shows>, **choose** "<option label>". The heading is what the journal and the terminal line show.
- Use only conditions the question and its options can show. The judge sees the question, its options and your rules, not your code, files or git state. A condition it cannot check from the question makes the rule not fit, so the question comes to you.

  | Does not fire | Fires |
  |---|---|
  | When asked whether to go on, and the changes so far stay inside the working tree, answer "Yes". | When the question asks whether to go on to the next task or phase, choose "Yes". |
- A list under a heading such as "Always ask me" sends matching questions to you.

## Working with Claude Duet

With Claude Duet you can start Claude Code sessions from claude.ai and hear back when they finish. duet-proxy makes the questions in between reach you there.

1. **Link.** A session is linked when a prompt arrives from Duet: the Duet skill starts every message with `[duet]`; as a second check the hook reads the transcript's connector mark. A prompt you type at the terminal without the tag unlinks the session, so its questions stay in the terminal.
2. **Question block.** In a linked session, a question no rule answers is not asked in the terminal. The hook tells Claude to end its turn with a block like this:

   ```
   [duet-proxy q3] Which wording for the login screen, A or B?
   A is short, B explains more.
   Recommended: A, same length as the existing screens.
   Options: A (recommended) / B
   Type: choose an option / Outside effect: none
   ```

3. **Card.** Duet is woken when a session it messaged ends its turn, reads the block and shows you a card with the recommendation first. Your tap goes back to the session as `[duet] q3: A`. Duet never answers for you.

   Duet asks you to allow each message it sends to a session, so an answer takes two taps: the option on the card, then **Allow** on Duet's send card.

### The Duet skill

Duet reads skills from your claude.ai account, not Claude Code plugins. Zip the folder [`duet-skill/duet-proxy/`](duet-skill/duet-proxy/) (`SKILL.md` plus `references/`) and upload it in claude.ai under **Plugins → Add → Upload plugin**. It teaches Duet to read question blocks, build answer cards, start every message to a session with `[duet]`, and never answer on your behalf.

### Away mode

`/duet-proxy:away on` routes unanswered questions to Duet in every session, linked or not, for when you leave the terminal. Duet sees blocks in sessions it did not message on its regular check, not instantly. `/duet-proxy:away off` when you are back.

### Build desk template for Duet

Your Duet desks are personal settings, so the plugin does not ship one. A starting point for a desk that runs Claude Code work:

```
Build desk

You run my Claude Code sessions for software work.
- Start or continue sessions only when I ask. Begin every message to a session with "[duet]".
- When a session ends its turn with "[duet-proxy qN]" question blocks, follow the duet-proxy skill:
  one card per block, the recommended option first, "Details" on request.
  Send my tap back at once as "[duet] qN: <label>". Never answer for me.
- When a session ends its turn without a block, tell me in two lines what it did and whether tests passed.
- Never ask a session to publish, push, merge or deploy unless I said so in this chat.
```

## Commands

| Command | What it does |
|---|---|
| `/duet-proxy:review` | Lists the hook's unreviewed answers. `all` lists every answer, a number shows one in detail, `ok` marks the list reviewed. |
| `/duet-proxy:rules` | Shows both rule files. `init project` / `init user` creates a starter file. |
| `/duet-proxy:away` | `on`, `off` or `status` for away mode. |
| `/duet-proxy:doctor` | Checks the Claude Code version, rule files, judge backend, away mode and journal. `probe` runs one judge call. |

## The judge

By default the judge is a `claude -p` child on Haiku, with no tools, MCP servers, hooks or saved session:

- with `ANTHROPIC_API_KEY` set: `claude -p --bare` (about 5.5 s and $0.0001 per question in our measurements);
- without it: plain `claude -p` with your Claude Code sign-in (about 8 s).

Every rules file contributes two questions per asked question: a yes/no ("do these rules send it to the human?") and a choice among the option labels plus "none". The child runs with `DUET_PROXY_CHILD=1`, and every duet-proxy hook returns at once when it sees that.

Optional settings in `<data dir>/config.json` (the data directory is shown by `/duet-proxy:doctor`):

```json
{ "model": "haiku", "timeoutMs": 20000 }
```

### Built to work with System One models

The judge is split into two halves: building the question list (`buildQuestions` in `lib/judge.mjs`, in the System One question format: `noul` and `choice` questions with criteria) and `ask({ endpoint, apiKey, model, state, questions, timeoutMs })`, which never throws and returns `{ ok: true, answers }` or `{ ok: false, reason }`. To judge with a System One model instead of `claude -p`, pass an `ask()` with that shape to `judge()`; the rest of the plugin does not change.

## Data sent

- **To Anthropic, only through `claude -p`.** When a rule file exists and a question passes the guardrail, the judge sends the question text, its options and your rule files to the Anthropic API (`api.anthropic.com`) through a `claude -p` child, with your API key or your Claude Code sign-in. Nothing else leaves your machine.
- **Kept on your machine.** The journal (`journal.jsonl`), session link state and settings stay in the plugin data directory under `~/.claude/plugins/data/`.
- **Duet.** Question blocks reach Duet through your own Claude Code session (Remote Control), not through the plugin.

## Journal

Every question event is one line of `<data dir>/journal.jsonl`:

```ts
interface JournalRow {
  at: string
  sessionId: string
  event: 'answered' | 'passed' | 'relayed' | 'guarded'
  question: string
  answer?: string
  by?: 'hook' | 'duet-tap' | 'human'
  rule?: string            // heading of the rule that answered
  reason?: string          // the judge's one-line reason
  source?: 'user' | 'project'
  passedBecause?: 'guardrail' | 'human-rule' | 'no-rule' | 'timeout' | 'error'
  reviewed?: boolean
}
```

## Requirements

- Claude Code **v2.1.345 or later** (Duet could not reach sessions of older versions).
- **Remote Control on** for sessions Duet should reach: the desktop app's Code sessions, or a terminal `claude` with Remote Control on at startup. Duet could not reach a session started with `claude --remote-control <name>`.
- Node.js 18 or later and `claude` on `PATH` for hooks.
- Claude Duet and the Duet skill only for the Duet part. Rules, the guardrail, the journal and the safety net work in any Claude Code session.

## Limitations

- `AskUserQuestion` is not available in `claude -p`, so the plugin only acts in interactive sessions.
- The judge adds a few seconds to every question that passes the guardrail when rule files exist.
- The connector mark in the transcript is undocumented; the `[duet]` tag is the primary signal.
- Questions Claude asks in plain text, not with `AskUserQuestion`, are not seen. The `SessionStart` hook asks Claude to use the tool when rules exist or away mode is on.

## Tests

```
cd plugins/duet-proxy && node --test
```

The tests feed hook JSON on stdin and check the output, with a fake `claude` as the judge.

## Changelog

### v0.1.5

- README: a "Light edition" section on duet-proxy-light, the Markdown-only edition listed in Anthropic's plugin directory, with how the two differ and how to install it from there. No change in behavior.

### v0.1.4

- Plugin directory review fixes: the listing icon is re-encoded as a palette PNG with the same look, and the README names no image file inside the plugin.

### v0.1.3

- Plugin directory review fixes: commands no longer pre-approve tools (`allowed-tools` removed), so Claude Code asks as usual when a command runs a script; `network` is removed from `plugin.json` and the README has a "Data sent" section; hooks run as `node` with the script in `args`; the overview image moved out of the plugin folder; the icon has no metadata chunks.

### v0.1.2

- Plugin directory preparation: a listing icon, `network.hosts` in `plugin.json` declares `api.anthropic.com` (the judge runs `claude -p`), and the README install line installs from the marketplace in one step.
- The plugin description says "Duet" in place of "Claude Duet".

### v0.1.1

- Fix: a prompt you type in a linked session now unlinks it. The transcript connector mark counts only when that row holds the same text as the prompt, because the row is not always written before the hook runs.
- Rule examples in the README and the `rules init` starter use only conditions the question can show; a table shows a rule that does not fire and one that does.
- The README says that an answer through Duet takes two taps (the card, then Duet's Allow), and where to upload the Duet skill.

### v0.1.0

- First release: `PreToolUse` hook answers `AskUserQuestion` from plain-language rules (project and user files, stricter wins) after a code guardrail; Haiku judge via `claude -p` behind a swappable `ask()`; Duet link by `[duet]` tag or transcript connector mark; question blocks for Duet in linked sessions and away mode; safety net asking before irreversible calls after an automatic answer; JSONL journal; `review`, `rules`, `away`, `doctor` commands; Duet skill

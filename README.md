# claude-plugins

A collection of Claude Code plugins by Yohei Nakanishi. New plugins are added over time as new workflows and use cases emerge.

## Plugins

### [ci-forge](./plugins/ci-forge) `v1.2.0`

Install self-contained GitHub Actions CI into any repository with one command.

`/ci-forge:init` detects whether the repo is a Claude plugin marketplace, asks which CI profile to enable (marketplace validation, repo hygiene, or both), and writes complete workflow files — no reusable-workflow references, no secrets, zero runtime dependency on this repository.

```
/plugin install ci-forge
```

### [devteam](./plugins/devteam) `v1.1.0`

Multi-agent development team orchestration with file-based message queues.

Assemble an AI-powered team where an Orchestrator delegates tasks to specialized agents — implementers, reviewers, evaluators, doc managers, and release managers — all coordinated via sprint contracts and a structured chain of command.

```
/plugin install devteam
```

### [dev-forge](./plugins/dev-forge) `v3.0.3`

Human As The Architect — integrated setup, knowledge base, and completion criteria for AI-assisted development.

Three capabilities in one plugin: **Setup** places agent team templates so the pipeline is ready in under a minute; **Guide** stores your guidelines, decisions, and domain concepts and injects the catalogue at every session start; **Gate** turns your completion criteria into machine-verifiable pass/fail checks with executable commands.

```
/plugin install dev-forge
```

### [git-flow](./plugins/git-flow) `v1.0.1`

Git workflow guardrails: warns on main-branch commits, creates PRs gated by /code-review, and sets up your GitHub noreply git identity.

Keep commits off `main` with an advisory branch-first hook, gate every pull request behind a `/code-review` pass before it is opened, and configure a privacy-preserving `<id>+<login>@users.noreply.github.com` commit identity — all in one plugin.

```
/plugin install git-flow
```

### [jev-dispatch](./plugins/jev-dispatch) `v0.3.0`

A model router judged by Jev (TypeSafe System One).

On every prompt, a hook asks Jev what kind of task it is, how hard, and whether it needs the earlier conversation; code then compares the resulting tier with your session's model and recommends delegating to a lighter subagent, or consulting a stronger one while the main agent keeps working. A second hook on the Agent tool can rewrite the `model` of each subagent launch to match how hard its brief is. Ships in Shadow Mode: decisions are only journaled and nothing is injected or rewritten until you switch to `advise` (hints) or `spawn.mode: apply` (subagent models).

```
/plugin install jev-dispatch
```

### [jev-gate](./plugins/jev-gate) `v0.10.0`

A stop-event gate judged by Jev (TypeSafe System One).

When an agent stops, a hook on `TaskCompleted`/`SubagentStop`/`Stop` asks what kind of stop it is: is this completion claim backed by an actual run, and — when nothing is being claimed — did this pause really need you? Both are failure modes Anthropic's Opus 5.5 playbook names, and the second is the common one in long-running work. Code settles the facts, Jev settles the meaning, code decides what happens. Ships in Shadow Mode: every verdict is recorded to a JSONL journal, nothing is ever blocked, and thresholds are chosen from the distribution afterwards.

```
/plugin install jev-gate
```

### [jev-toolscope](./plugins/jev-toolscope) `v0.1.1`

A tool scoper judged by Jev (TypeSafe System One).

On every prompt, a hook asks Jev one yes/no question per MCP tool in the session — "does this request need this tool?" — in a single request (150 tools in about 250 ms), and stores the answer as the prompt's scope. In `advise` mode the agent is pointed at the in-scope tools (with a ready `ToolSearch select:` query) and you see a one-line summary; in `enforce` mode a `PreToolUse` guard also denies calls to MCP servers outside the scope (per tool with `guardLevel: "tool"`). Ships in Shadow Mode: scopes and would-be denials are only journaled, and `/jev-toolscope:status` reports how often the scope held the tool the agent actually called.

```
/plugin install jev-toolscope
```

### [dispatch-meter](./plugins/dispatch-meter) `v0.1.0`

A live meter for jev-dispatch, written as a Claude Code mod (function hooks).

Shows how jev-dispatch judged each prompt and each subagent launch of the current session: a band above the prompt with the latest tier, difficulty and action, a `/dispatch` pane with the session's decisions, toasts for routed launches and delegate/consult recommendations, a `jev: <tier>` status line, and a decision line under each Agent tool row. Read-only: it never blocks or changes a prompt or tool call. Requires [jev-dispatch](./plugins/jev-dispatch): the meter only reads the journal jev-dispatch writes, and stays quiet without it.

```
/plugin install dispatch-meter
```

### [duet-proxy](./plugins/duet-proxy) `v0.1.4`

Answer-first for Claude Code questions, with Claude Duet for the rest.

When Claude asks with `AskUserQuestion`, a `PreToolUse` hook answers before you see it if one of your own plain-language rules fits (project and user rule files, the stricter wins; a small model judges, and only an offered option is ever used). A code guardrail sends anything irreversible, secret or leaving the machine to you, and after an automatic answer an irreversible `Bash`/`Write`/`Edit` call asks for your approval. In a session linked to Claude Duet, a question no rule answers ends the turn as a question block that Duet shows you as a card with a recommendation. Every automatic answer is journaled; `/duet-proxy:review` lists them.

```
/plugin install duet-proxy
```

### [duet-proxy-light](./plugins/duet-proxy-light) `v0.1.0`

Answer-first for Claude Code questions, in Markdown only: the light edition of duet-proxy.

Before Claude calls `AskUserQuestion`, the answer-first skill has it read your plain-language rules (the same files as duet-proxy; the stricter wins, and only an offered option is ever used) and go on with the answer they give. A guardrail sends anything irreversible, secret or leaving the machine to you, and after an answer from the rules Claude asks before actions that cannot be undone. When the latest message starts with `[duet]` or away mode is on, a question no rule answers ends the turn as a question block for Duet. No hooks or scripts: Claude follows instructions, so it is less strict than duet-proxy.

```
/plugin install duet-proxy-light
```

### [genpptx](./plugins/genpptx) `v1.4.4`

Generates PowerPoint presentations from content files (meeting notes, memos).

Provide a content file and the plugin designs a story-driven slide structure, produces a `spec.yaml`, and outputs `.pptx` + `.html` — end to end.

```
/plugin install genpptx
```

### [mcpa](./plugins/mcpa) `v1.1.0`

Add a stdio MCP server to Claude Code interactively or with arguments.

A wrapper around `claude mcp add` that guides you through server name, command, args, env vars, and scope — or accepts them all as flags for one-shot registration.

```
/plugin install mcpa
```

### [mcpd](./plugins/mcpd) `v1.1.0`

Diagnose MCP server configuration, connectivity, and available tools.

Reads all MCP configuration files (global and project-level), checks environment variables, verifies server connectivity, and lists available tools — all in one command.

```
/plugin install mcpd
```

### [mcpg](./plugins/mcpg) `v1.1.0`

Generate MCP server scaffold and tool implementation code from a natural language description.

Describe what tools you want in plain language, choose TypeScript or Python, and get a working server skeleton — complete with input schemas and handler logic — ready to install.

```
/plugin install mcpg
```

### [mcpl](./plugins/mcpl) `v1.1.0`

Tail and display MCP server stderr logs in real time.

With no arguments it shows the logs of all configured servers in one combined view; pass `--server` to monitor a single server in real time.

```
/plugin install mcpl
```

### [mcpr](./plugins/mcpr) `v1.1.0`

Run MCP server tools directly and inspect their responses.

Call any tool with explicit arguments for scripted use, or use interactive mode to walk through server → tool → argument input step by step.

```
/plugin install mcpr
```

### [mcpx](./plugins/mcpx) `v1.1.0`

Interactively explore MCP server tools and their input schemas.

Drill down from server → tool → schema to inspect parameter names, types, and descriptions — without writing any code.

```
/plugin install mcpx
```

### [obsidian-archive](./plugins/obsidian-archive) `v1.3.0`

Summarizes Claude Code sessions into an Obsidian vault — on demand, and automatically when a session ends — and brings open carry-over items back into the next session.

Each note captures what you built, decided, and carried over. Run `/obsidian-archive:archive` any time; at session end a background summarizer saves the rest; at the next session start the unchecked carry-over items are handed to the agent. Code fixes the file name, frontmatter and section headings so notes stay machine-readable.

```
/plugin install obsidian-archive
```

### [slide-revive](./plugins/slide-revive) `v1.0.0`

Rebuild NotebookLM slide PDFs as fully editable PPTX files using Vision AI.

NotebookLM exports embed each slide as a flat image with no editable content. slide-revive runs every page through Claude's Vision AI, reconstructs titles, bullets, and tables as native PPTX objects, and outputs `.pptx` + `.html` — no external API key required.

```
/plugin install slide-revive
```

## Installation

Add the marketplace once, then install any plugin by name:

```
/plugin marketplace add yn01/claude-plugins
/plugin install <plugin-name>
```

## Versioning

Versions follow [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`):

| Increment | When to use |
|-----------|-------------|
| `MAJOR` | Breaking changes — commands renamed/removed, behavior changed incompatibly |
| `MINOR` | New features added in a backward-compatible manner |
| `PATCH` | Bug fixes, documentation updates, minor refinements |

Version is declared in each plugin's `.claude-plugin/plugin.json`. If omitted, Claude Code falls back to the git commit SHA.

## Changelog

### 2026-12-21
- Update **mcpa** v1.1.0 — plugin directory review fixes: the command no longer pre-approves `Bash`, so Claude Code asks before each shell command it runs; MIT license and listing icon added, empty `hooks/hooks.json` removed
- Update **mcpl** v1.1.0 — plugin directory review fixes: the command no longer pre-approves `Bash`, so Claude Code asks before each shell command it runs; MIT license and listing icon added, empty `hooks/hooks.json` removed
- Update **mcpg** v1.1.0 — plugin directory review fixes: the command pre-approves only `Read`; Claude Code now asks before each shell command or file write; MIT license and listing icon added, empty `hooks/hooks.json` removed
- Update **mcpx** v1.1.0 — plugin directory review fixes: the command pre-approves only `Read`, `Glob`; Claude Code now asks before each shell command; MIT license and listing icon added, empty `hooks/hooks.json` removed
- Update **mcpd** v1.1.0 — plugin directory review fixes: the command pre-approves only `Read`, `Glob`, `Grep`; Claude Code now asks before each shell command; MIT license and listing icon added, empty `hooks/hooks.json` removed
- Update **mcpr** v1.1.0 — plugin directory review fixes: the command pre-approves only `Read`, `Glob`; Claude Code now asks before each shell command; MIT license and listing icon added, empty `hooks/hooks.json` removed
- Update **ci-forge** v1.2.0 — plugin directory preparation: `/ci-forge:init` pre-approves only `Read` and `Glob` (git, file writes and the profile question go through the normal permission prompt), `plugin.json` declares `"license": "MIT"`, the plugin carries the shared listing icon, and marketplace-validate installs the Claude Code CLI from npm again (no download-and-run command in the template)

### 2026-12-20
- Docs: submission guide records the duet-proxy-light submission, the portal's six steps as they appear, validating a PR branch before merging, and how to check a skill headless
- Add **duet-proxy-light** v0.1.0 — the Markdown-only edition of duet-proxy: an answer-first skill checks the duet-proxy rule files before `AskUserQuestion` (guardrail, stricter wins, only an offered option, ask before what cannot be undone after an answer from the rules), question blocks for Duet when the latest message starts with `[duet]` or away mode is on, `rules`, `away` and `review` commands, and the Duet skill; no hooks, scripts or MCP server

### 2026-12-19
- Docs: submission guide records duet-proxy 0.1.4's portal result, that any blocking finding stops the submission at its first step, and what Verified status requires (a real company with a proven domain), so plugins with hooks or scripts stay on this marketplace
- Update **duet-proxy** v0.1.4 — plugin directory review fixes: the listing icon is re-encoded as a palette PNG with the same look, and the README names no image file inside the plugin
- Fix shared listing icon (`assets/icons/shimaenaga.png`): re-encoded as a 64-color palette PNG so its bytes no longer match the directory's download-and-run scan; the submission guide records the portal's image findings
- Update **duet-proxy** v0.1.3 — plugin directory review fixes: commands drop `allowed-tools`, `network` leaves `plugin.json` and the README gains a "Data sent" section, hooks run as `node` with the script in `args`, the overview image moves out of the plugin folder, and the icon has no metadata chunks
- Docs: plugin directory submission guide (`docs/directory-submission.md`), including the developer portal's limits for non-Verified organizations, and the shared listing icon (`assets/icons/shimaenaga.png`, metadata stripped)
- Update **duet-proxy** v0.1.2 — plugin directory preparation: listing icon, `network.hosts` declares `api.anthropic.com` for the judge, one-step install line in the README, and the description says "Duet" in place of "Claude Duet"
- Update **duet-proxy** v0.1.1 — a typed prompt now unlinks a Duet-linked session (the transcript connector mark must match the prompt); rule examples and the `rules init` starter use only conditions the question can show; README notes the two taps per answer through Duet and where to upload the Duet skill
- Add **duet-proxy** v0.1.0 — a `PreToolUse` hook answers `AskUserQuestion` from plain-language rules (project and user files, stricter wins) after a code guardrail, with a Haiku judge behind a swappable `ask()`; sessions linked to Claude Duet (`[duet]` tag) or in away mode turn unanswered questions into question blocks for one-tap cards; asks before irreversible calls after an automatic answer; JSONL journal and `review`, `rules`, `away`, `doctor` commands; Duet skill included

### 2026-11-13
- Add **dispatch-meter** v0.1.0 — live meter for jev-dispatch as a Claude Code mod: band above the prompt, `/dispatch` pane, toasts, status line, and a decision line under Agent tool rows

### 2026-10-12
- Update **obsidian-archive** to v1.3.0 — carry-over at session start, on by default (`carry_over`): a code-only `SessionStart` hook hands the agent the unchecked `## 未完了・次回への持ち越し` items of the project's newest note (≤ 14 days) that still has any, so a newer note with nothing open does not hide older work; skipped on resume and compaction
- Update **obsidian-archive** to v1.2.0 — auto-save at session end, on by default (`auto_save`, `auto_save_model` = `sonnet`): a `SessionEnd` hook starts a detached `claude -p` (no tools, MCP, hooks or saved session) on a cut-down transcript; headless runs are skipped; a session that already has a note gets a follow-up note for the later work only (`part`, `continues`); outcomes logged to `auto-save.jsonl`
- Update **obsidian-archive** to v1.1.0 — the main agent writes the summary (the `summarizer` subagent, which could not see the conversation, is removed); file name, frontmatter (`project` = git root, `session_id`, `branch`) and fixed headings come from `scripts/write-note.mjs`; settings move to the plugin data directory; breaking: `filename_format` and `auto_save_interval_minutes` removed, default folder `Summaries`; the never-working auto-save hooks are removed and `validate --strict` passes

### 2026-10-07
- Fix **jev-toolscope** to v0.1.1 — a short reply ("yes", "お願いします") is judged together with the agent's last message instead of keeping the previous scope, so approving an offered action is no longer blocked in `enforce` (contract `scope@2`); the project config is read from the session's project root (`CLAUDE_PROJECT_DIR`), so a `cd` by the agent no longer drops it
- Add **jev-toolscope** v0.1.0 — Jev judges which MCP tools each prompt needs (one Noul per tool, one request), hints them to the agent in `advise` mode and denies calls to out-of-scope MCP servers in `enforce` mode; tool catalog from `/jev-toolscope:scan` plus the session transcript; Shadow Mode by default

### 2026-10-05
- Update **jev-dispatch** to v0.3.0 — breaking: the TypeSafe API key now comes from the plugin's `userConfig` (sensitive, stored in the system credential store) instead of `TYPESAFE_API_KEY`; migration: configure the key via `/plugin` > Installed > Configure options and remove the old env entry
- Update **jev-gate** to v0.10.0 — breaking: same `userConfig` key change as jev-dispatch; adds a `SessionStart` health check that `/jev-gate:doctor` now reports instead of sending its own request
- Fix **ci-forge** to v1.1.1 — marketplace-validate installs Claude Code with the native installer; the npm package lagged (2.1.197 vs 2.1.285), so CI validated with an old validator
- Update **jev-dispatch** to v0.2.1 — docs: roadmap removed from the repo
- Update **git-flow** to v1.0.1 — docs: README no longer lists planned features
- Update **obsidian-archive** to v1.0.1 — docs: README describes only the working manual commands; the auto-save hook claims are removed
- Update **jev-gate** to v0.9.3 — docs: README and implementation plan no longer carry unbuilt-gate specs
- Update **ci-forge** to v1.1.0 — marketplace-validate now runs `claude plugin validate --strict` on the marketplace and every plugin, with an optional `.github/validate-strict-exempt.txt` allowlist (exempt plugins are known failures: reported as EXEMPT, never blocking; CI fails once an exempt plugin passes); the Claude Code CLI version is printed

### 2026-10-04
- Update **jev-dispatch** to v0.2.0 — subagent routing: a `PreToolUse` hook on the Agent tool asks Jev how hard the subagent's brief is and, in apply mode, rewrites the call's `model` up or down to match (shadow by default; `spawn.respectExplicit`, `spawn.maxTier`, `spawn.subagentTypes`)
- Fix **jev-dispatch** to v0.1.1 — machine-generated `UserPromptSubmit` messages (subagent hand-backs, task notifications) are skipped instead of being judged; configurable via `skip.systemPrefixes`

### 2026-10-03
- Add **jev-dispatch** v0.1.0 — model router judged by Jev (TypeSafe System One); `UserPromptSubmit` hook classifies task kind, difficulty and context dependence, then recommends delegating to a lighter subagent or consulting a stronger one, Shadow Mode by default, JSONL decision journal

### 2026-10-02
- Update **jev-gate** to v0.9.2 — `/jev-gate:status` and `/jev-gate:doctor` show the effective delivery (shadow / advisory / enforce) and which config files were actually read; `mode: enforce` alone could not say whether the gate would block
- Fix **jev-gate** to v0.9.1 — advisory mode (Enforce with a block budget of 0) now says it is advisory instead of reporting an exhausted budget, and a recorded test failure is shown rather than dropped when a block is withheld

### 2026-10-01
- Fix **jev-gate** to v0.9.0 — `completion@3`: recognise `node --test`, `prettier --check`, `npm run format:check` and `gh pr checks` as verification (five of the first seven blocks were agents that had verified with them); stamp the contract on every row; skip `Explore` and `Plan` subagents by default; add a test suite and a labelling specification

### 2026-09-30
- Update **jev-gate** to v0.8.0 — make the decision contract a versioned component (`lib/contracts/completion.mjs`) and rewrite it as `completion@2`: only questions that can be read off the message go to Jev, confidence is computed as `max(p, 1−p)` and routes, and the coverage question is retired

### 2026-09-26
- Fix **jev-gate** to v0.7.0 — read a subagent's commands from its own transcript; v0.6.0 had fixed the message but left the facts coming from the parent, so every subagent verdict blocked
- Fix **jev-gate** to v0.6.0 — take the final message from `last_assistant_message` instead of the transcript; on `SubagentStop` the transcript is the parent's, so 61% of all verdicts so far judged the wrong agent

### 2026-09-25
- Update **jev-gate** to v0.5.0 — reword `claims_done` after a spot-check of 33 real verdicts found 11 completion announcements misrouted into the early-stop branch; the replacement was measured on those same messages
- Fix **jev-gate** to v0.4.1 — count each branch's decisive rows towards the Enforce criterion instead of every answer returned; the looser count was both flattering the sample and hiding a clean separation in `blocked_on_user`

### 2026-09-24
- Update **jev-gate** to v0.4.0 — replace `evidence_present` with `evidence_covers_claim`; 66 real verdicts showed the old question agreed with `commandCount > 0` every time, so it was asking Jev for a fact code already had
- Fix **jev-gate** to v0.3.0 — store the verdict journal and block counters in the per-plugin data directory (`CLAUDE_PLUGIN_DATA`) instead of squatting at `~/.claude/jev-gate/`

### 2026-09-23
- Add **jev-gate** v0.2.5 — stop-event gate judged by Jev (TypeSafe System One); completion-evidence and early-stop detection, Shadow Mode by default, JSONL verdict journal, `/jev-gate:status` `/jev-gate:mode` `/jev-gate:doctor`

### 2026-07-05
- Fix **dev-forge** to v3.0.3 — plugin directory resolution in init/team/gate/guide commands used the nonexistent `claude plugin path`; now resolved via `claude plugin list --json` installPath
- Add **ci-forge** v1.0.0 — `/ci-forge:init` installs self-contained GitHub Actions CI (marketplace-validate, repo-hygiene) into any repo
- Add **git-flow** v1.0.0 — branch-first guard hook, review-gated /git-flow:pr, and /git-flow:setup-git-identity
- Fix **dev-forge** to v3.0.2 — use version-independent `${CLAUDE_PLUGIN_ROOT}` for hook paths; the SessionStart guide auto-injection and PreToolUse(Bash) gate warning were broken by a hardcoded `3.0.0/` cache path

### 2026-07-04
- Fix **dev-forge** to v3.0.1 — add architecture diagram to README
- Update **dev-forge** to v3.0.0 — integrated release; absorbs dev-guide and dev-gate into a single plugin; adds `/dev-forge:guide` and `/dev-forge:gate` commands; removes dependency on sister plugins; project files moved to `.dev-forge/guide/` and `.dev-forge/gate/`
- Remove **dev-gate** — functionality integrated into dev-forge v3.0.0
- Remove **dev-guide** — functionality integrated into dev-forge v3.0.0

### 2026-06-27
- Fix **dev-gate** to v1.0.1 — hooks.json script path updated to plugin cache directory
- Fix **dev-guide** to v1.0.1 — hooks.json script path updated to plugin cache directory
- Fix **dev-forge** to v2.0.2 — bump plugin.json version to match README (missed in v2.0.1)
- Fix **dev-forge** to v2.0.1 — add hooks.json with script paths pointing to plugin cache directory

### 2026-05-29
- Update **dev-forge** to v2.0.0 — complete rewrite as Human As The Architect starter kit; removes tmux/SQLite/PM/Bug Council infrastructure; adds init + team commands with fullstack/backend-only/minimal presets
- Add **dev-gate** v1.0.0 — machine-verifiable completion criteria with automatic pass/fail verification; commands: define, verify, list, template
- Add **dev-guide** v1.0.0 — human-authored knowledge base with automatic session-start injection; commands: add, list, query, inject

### 2026-04-27
- Update **dev-forge** to v1.5.1 — fix project-manager missing from bulk agent operations; update sprint-workflow and escalation-rules docs

### 2026-04-26
- Update **dev-forge** to v1.5.0 — cross-team agent re-routing to Project Manager, Orchestrator scope tightened, explorer re-classified as shared resource

### 2026-04-25
- Update **dev-forge** to v1.4.0 — Project Manager agent (PMBOK 8th edition), role redistribution between Orchestrator and PM, updated communication hierarchy

### 2026-04-19
- Update **dev-forge** to v1.2.0 — model profiles (economy/balanced/quality), runtime model switching without restart, `/dev-forge:model` command, model aliases (opus/sonnet/haiku)

### 2026-04-17
- Update **dev-forge** to v1.1.0 — auto-assign learning numbers, add `learn status` subcommand, add Key Concepts glossary to README

### 2026-04-07
- Add **dev-forge** v1.0.0 — SQLite-backed multi-agent development team with wiki, learnings, and bug council escalation

### 2026-04-05
- Add **slide-revive** v1.0.0 — rebuild NotebookLM slide PDFs as editable PPTX using Vision AI

### 2026-04-03
- Add **mcpl** v1.0.0 — tail and display MCP server stderr logs in real time

### 2026-04-02
- Add **mcpa** v1.0.0 — add stdio MCP servers to Claude Code interactively or with arguments
- Add **mcpg** v1.0.0 — generate MCP server scaffold from natural language description
- Add **mcpr** v1.0.0 — run MCP server tools directly and inspect responses
- Add **mcpx** v1.0.0 — interactive MCP server tool explorer

### 2026-04-01
- Add **mcpd** v1.0.0 — MCP server diagnostic plugin

### 2026-03-28
- Update **devteam** to v1.1.0 — sprint contracts, evaluator agents, communication rules

### 2026-03-17
- Add **devteam** v1.0.0 — multi-agent development team orchestration
- Add **genpptx** v1.0.0 — PowerPoint generation from content files
- Add **obsidian-archive** v1.0.0 — automatic session archiving to Obsidian


# mcpl — MCP Log Tail

A Claude Code plugin that tails MCP server stderr logs in real time and shows them formatted.

## Role vs the other MCP plugins

| Plugin | Role |
|-----------|------|
| **mcpa** | Register MCP servers with Claude Code |
| **mcpd** | Diagnose MCP configuration, connectivity and tool lists |
| **mcpx** | Explore MCP server tools and their schemas interactively |
| **mcpr** | Run MCP server tools directly and check the results |
| **mcpg** | Generate MCP server scaffolds |
| **mcpl** | Watch MCP server stderr logs in real time |

## Prerequisites

- macOS
- Claude Code installed
- The target MCP server writes its log to one of:
  - `~/Library/Logs/Claude/mcp-server-<name>.log` (Claude Desktop)
  - `~/.claude/logs/mcp-server-<name>.log` (Claude Code)

## Installation

```
/plugin marketplace add yn01/claude-plugins
/plugin install mcpl
```

## Commands

### `/mcpl:tail` — Show logs in real time

#### No arguments (all-servers mode)

Shows the logs of every MCP server registered in the configuration files in one combined view.

```
/mcpl:tail
```

Configuration files read (searched in order):
- `~/Library/Application Support/Claude/claude_desktop_config.json`
- `~/.claude/claude_desktop_config.json`
- `~/.claude.json`
- `.mcp.json` (current directory)
- `.claude/settings.json` (current directory)

Example output:

```
📋 MCP Log Tail
══════════════════════════════════════
Servers: github, filesystem, notion
Press Ctrl+C to stop
──────────────────────────────────────

[14:32:01] [github]      Server started on stdio
[14:32:01] [filesystem]  Server started on stdio
[14:32:05] [github]      Tool called: search_repos
[14:32:05] [github]      → {"q":"mcp","sort":"stars"}
[14:32:06] [github]      ✓ Returned 10 results (230ms)
[14:32:10] [notion]      ❌ ERROR: NOTION_API_KEY is not set
[14:32:15] [filesystem]  Tool called: read_file
[14:32:15] [filesystem]  → {"path":"/tmp/test.txt"}
[14:32:15] [filesystem]  ✓ OK (12ms)
```

#### `--server <name>` (single-server mode)

Shows the log of one server only. The server-name prefix is left out.

```
/mcpl:tail --server github
/mcpl:tail --server my-api-server --lines 50
```

Options:
- `--server <name>` — the MCP server to watch
- `--lines <n>` — how many past log lines to show first (default: 20)

Example output:

```
📋 MCP Log Tail — github
══════════════════════════════════════
Press Ctrl+C to stop
──────────────────────────────────────

[14:32:01] Server started on stdio
[14:32:05] Tool called: search_repos
[14:32:05] → {"q":"mcp","sort":"stars"}
[14:32:06] ✓ Returned 10 results (230ms)
```

## Log file paths

MCP server logs are written to these two places:

| Environment | Path |
|------|------|
| Claude Desktop (macOS) | `~/Library/Logs/Claude/mcp-server-<name>.log` |
| Claude Code | `~/.claude/logs/mcp-server-<name>.log` |

Both paths are searched, and every file that exists is tailed. When none is found:

```
⚠️  github: log file not found
    Paths tried:
      ~/Library/Logs/Claude/mcp-server-github.log
      ~/.claude/logs/mcp-server-github.log
```

## Log level icons

| Icon | Matched keywords |
|---------|--------------|
| ❌ | Lines containing `ERROR` or `error` |
| ⚠️ | Lines containing `WARN` or `warning` |
| ℹ️ | Lines containing `INFO` or `info` |
| (none) | Anything else |

## Changelog

### v1.1.0 — 2026-12-21
- Plugin directory review fixes: the command no longer pre-approves `Bash`, so Claude Code asks before each shell command it runs; MIT license added; listing icon added; empty `hooks/hooks.json` removed; README translated into English

### v1.0.0 — 2026-04-03
- Initial release

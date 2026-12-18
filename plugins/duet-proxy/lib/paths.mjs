// duet-proxy — where things live.
//
// Claude Code gives every plugin its own directory under
// ~/.claude/plugins/data/<plugin>-<marketplace>/ and points CLAUDE_PLUGIN_DATA at
// it for hooks. Commands run by Claude through Bash may not have it, so the glob
// finds the installed directory; FALLBACK_DIR is the last resort.

import { readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export function userDir() {
  return join(homedir(), '.claude', 'duet-proxy');
}

function findInstalledDataDir() {
  const base = join(homedir(), '.claude', 'plugins', 'data');
  try {
    const dirs = readdirSync(base).filter((d) => d === 'duet-proxy' || d.startsWith('duet-proxy-')).map((d) => join(base, d));
    // Several can exist (other marketplaces, --plugin-dir runs): take the one written to last.
    const mtime = (d) => {
      try {
        return statSync(join(d, 'journal.jsonl')).mtimeMs;
      } catch {
        return 0;
      }
    };
    dirs.sort((a, b) => mtime(b) - mtime(a));
    return dirs[0] ?? null;
  } catch {
    return null;
  }
}

export function dataDir() {
  return process.env.CLAUDE_PLUGIN_DATA || findInstalledDataDir() || join(userDir(), 'data');
}

export function journalPath(dir = dataDir()) {
  return join(dir, 'journal.jsonl');
}

export function projectRulesPath(cwd) {
  return join(cwd, '.duet-proxy', 'rules.md');
}

export function userRulesPath() {
  return join(userDir(), 'rules.md');
}

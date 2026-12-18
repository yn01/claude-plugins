#!/usr/bin/env node
// duet-proxy — check the setup.
//   doctor.mjs [projectDir]          static checks
//   doctor.mjs [projectDir] --probe  also run one judge call against your rules

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../lib/config.mjs';
import { judge } from '../lib/judge.mjs';
import { dataDir, journalPath, projectRulesPath, userRulesPath } from '../lib/paths.mjs';
import { loadRules } from '../lib/rules.mjs';
import { readAway } from '../lib/state.mjs';
import { readJournal } from '../lib/journal.mjs';

const MIN = [2, 1, 345];

export function versionOk(text) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(text || '');
  if (!m) return false;
  const v = m.slice(1).map(Number);
  for (let i = 0; i < 3; i++) if (v[i] !== MIN[i]) return v[i] > MIN[i];
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  const cwd = args.find((a) => !a.startsWith('--')) || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const dir = dataDir();
  const cfg = loadConfig(dir);
  const rules = loadRules(cwd);

  let version = '';
  try {
    version = execFileSync(process.env.DUET_PROXY_CLAUDE_BIN || 'claude', ['--version'], { encoding: 'utf8', timeout: 10000 }).trim();
  } catch {
    version = '';
  }
  const rows = readJournal(journalPath(dir));
  const count = (e) => rows.filter((r) => r.event === e).length;

  const line = (k, v) => console.log(`${k.padEnd(18)}${v}`);
  line('node', process.version);
  line('claude', version ? `${version}${versionOk(version) ? '' : '  ← needs 2.1.345 or later for Duet to reach sessions'}` : 'NOT FOUND on PATH  ← the judge cannot run');
  line('user rules', rules.some((r) => r.source === 'user') ? userRulesPath() : `none (${userRulesPath()})`);
  line('project rules', rules.some((r) => r.source === 'project') ? projectRulesPath(cwd) : `none (${projectRulesPath(cwd)})`);
  line('judge backend', `claude -p ${process.env.ANTHROPIC_API_KEY ? '--bare (ANTHROPIC_API_KEY set)' : '(your Claude Code sign-in)'}, model ${cfg.model}, timeout ${cfg.timeoutMs} ms`);
  line('away mode', readAway(dir).on ? 'ON' : 'off');
  line('data dir', dir);
  line('journal', `${rows.length} rows: answered ${count('answered')}, passed ${count('passed')}, relayed ${count('relayed')}, guarded ${count('guarded')}`);
  if (!rules.length) console.log('\nNo rules yet: every question goes to you. Run /duet-proxy:rules to create a starter file.');

  if (args.includes('--probe') && rules.length) {
    const q = { question: 'duet-proxy doctor probe: shall I continue with the next step?', header: 'Probe',
      options: [{ label: 'Yes' }, { label: 'No' }], multiSelect: false };
    const res = await judge([q], rules, { model: cfg.model, timeoutMs: cfg.timeoutMs });
    line('probe', res.ok ? `ok in ${res.latencyMs} ms → ${JSON.stringify(res.results[0])}` : `FAILED: ${res.reason}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();

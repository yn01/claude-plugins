import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FAKE = join(ROOT, 'tests', 'fixtures', 'fake-claude.mjs');

/** A sandbox: HOME, plugin data dir and project dir, all temporary. */
export function sandbox({ userRules, projectRules } = {}) {
  const base = mkdtempSync(join(tmpdir(), 'duet-proxy-test-'));
  const home = join(base, 'home');
  const data = join(base, 'data');
  const project = join(base, 'project');
  mkdirSync(home, { recursive: true });
  mkdirSync(data, { recursive: true });
  mkdirSync(project, { recursive: true });
  if (userRules) {
    mkdirSync(join(home, '.claude', 'duet-proxy'), { recursive: true });
    writeFileSync(join(home, '.claude', 'duet-proxy', 'rules.md'), userRules);
  }
  if (projectRules) {
    mkdirSync(join(project, '.duet-proxy'), { recursive: true });
    writeFileSync(join(project, '.duet-proxy', 'rules.md'), projectRules);
  }
  return { base, home, data, project, log: join(base, 'fake.log') };
}

/** Run a hook script with `input` on stdin. Returns { status, out (parsed or null), stdout }. */
export function runHook(script, input, sb, env = {}) {
  const r = spawnSync(process.execPath, [join(ROOT, 'hooks', script)], {
    input: JSON.stringify(input),
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH,
      HOME: sb.home,
      CLAUDE_PLUGIN_DATA: sb.data,
      DUET_PROXY_CLAUDE_BIN: FAKE,
      FAKE_CLAUDE_LOG: sb.log,
      ...env,
    },
    timeout: 30000,
  });
  let out = null;
  try {
    out = r.stdout ? JSON.parse(r.stdout) : null;
  } catch {
    out = 'UNPARSEABLE';
  }
  return { status: r.status, out, stdout: r.stdout, stderr: r.stderr };
}

export function askInput(sb, questions, extra = {}) {
  return {
    session_id: 'sess-1', hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', cwd: sb.project,
    tool_input: { questions }, ...extra,
  };
}

export const Q_NEXT = {
  question: 'Shall I go on to the next task?', header: 'Next',
  options: [{ label: 'Yes', description: 'Continue' }, { label: 'No', description: 'Stop here' }], multiSelect: false,
};
export const Q_WORDING = {
  question: 'Which wording for the login screen, A or B?', header: 'Wording',
  options: [{ label: 'A (Recommended)', description: 'Short' }, { label: 'B', description: 'Longer' }], multiSelect: false,
};

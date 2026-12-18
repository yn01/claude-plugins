// hooks/guard.mjs: after a hook answer, an irreversible call asks the human.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runHook, sandbox } from './helpers.mjs';
import { isIrreversible } from '../lib/irreversible.mjs';

function withLast(sb, event, at = '2026-12-19T10:00:00.000Z') {
  writeFileSync(join(sb.data, 'journal.jsonl'), JSON.stringify({ at, sessionId: 'sess-1', event, question: 'q', answer: 'Yes', by: 'hook' }) + '\n');
}
const bash = (sb, command) => ({ session_id: 'sess-1', cwd: sb.project, tool_name: 'Bash', tool_input: { command } });

test('force-push after a hook answer: ask, never allow', () => {
  const sb = sandbox();
  withLast(sb, 'answered');
  const r = runHook('guard.mjs', bash(sb, 'git push --force origin main'), sb);
  assert.equal(r.out.hookSpecificOutput.permissionDecision, 'ask');
  assert.match(r.out.hookSpecificOutput.permissionDecisionReason, /answered by the hook/);
});

test('a harmless command after a hook answer: no output', () => {
  const sb = sandbox();
  withLast(sb, 'answered');
  assert.equal(runHook('guard.mjs', bash(sb, 'npm test'), sb).stdout, '');
});

test('irreversible command when the human answered last: no output', () => {
  const sb = sandbox();
  withLast(sb, 'passed');
  assert.equal(runHook('guard.mjs', bash(sb, 'rm -rf build'), sb).stdout, '');
});

test('a user prompt after the hook answer puts the human back in the loop', () => {
  const sb = sandbox();
  withLast(sb, 'answered', '2026-12-19T10:00:00.000Z');
  mkdirSync(join(sb.data, 'sessions'), { recursive: true });
  writeFileSync(join(sb.data, 'sessions', 'sess-1.json'), JSON.stringify({ lastPromptAt: '2026-12-19T10:05:00.000Z' }));
  assert.equal(runHook('guard.mjs', bash(sb, 'git push'), sb).stdout, '');
});

test('Write outside the project after a hook answer: ask', () => {
  const sb = sandbox();
  withLast(sb, 'answered');
  const r = runHook('guard.mjs', { session_id: 'sess-1', cwd: sb.project, tool_name: 'Write', tool_input: { file_path: '/etc/hosts' } }, sb);
  assert.equal(r.out.hookSpecificOutput.permissionDecision, 'ask');
});

test('isIrreversible', () => {
  const p = '/work/proj';
  for (const c of ['rm -rf dist', 'git push', 'git reset --hard HEAD~1', 'gh pr merge 3', 'npm publish', 'git clean -fd', 'git branch -D x'])
    assert.ok(isIrreversible('Bash', { command: c }, p), c);
  for (const c of ['ls -la', 'git status', 'node --test', 'git commit -m x', 'rm file.txt'])
    assert.equal(isIrreversible('Bash', { command: c }, p), null, c);
  assert.ok(isIrreversible('Edit', { file_path: '/work/proj/.env' }, p));
  assert.ok(isIrreversible('Write', { file_path: '/work/other/x.js' }, p));
  assert.equal(isIrreversible('Write', { file_path: '/work/proj/src/x.js' }, p), null);
  assert.equal(isIrreversible('Write', { file_path: 'src/x.js' }, p), null);
});

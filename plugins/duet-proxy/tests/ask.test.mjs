// hooks/ask.mjs fed hook JSON on stdin, with a fake `claude` as the judge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { askInput, runHook, sandbox, Q_NEXT, Q_WORDING } from './helpers.mjs';

const RULES = '# May answer\n\n## Phase done\nWhen asked whether to go on to the next task, answer "Yes".\n';
const yes = (src = 'user') => JSON.stringify({
  [`q1.${src}.human`]: { noul: 0.02 },
  [`q1.${src}.answer`]: { choice: 'o1', confidence: 0.9, rule: 'Phase done', reason: 'asks to go on' },
});
const journal = (sb) => existsSync(join(sb.data, 'journal.jsonl'))
  ? readFileSync(join(sb.data, 'journal.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];

test('a rule that fits answers the question with one of its labels', () => {
  const sb = sandbox({ userRules: RULES });
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: yes() });
  assert.equal(r.status, 0);
  const h = r.out.hookSpecificOutput;
  assert.equal(h.hookEventName, 'PreToolUse');
  assert.equal(h.permissionDecision, 'allow');
  assert.deepEqual(h.updatedInput.answers, { [Q_NEXT.question]: 'Yes' });
  assert.deepEqual(h.updatedInput.questions, [Q_NEXT]);
  assert.match(r.out.systemMessage, /Phase done/);
  const rows = journal(sb);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].event, 'answered');
  assert.equal(rows[0].by, 'hook');
  assert.equal(rows[0].answer, 'Yes');
  assert.equal(rows[0].rule, 'Phase done');
  assert.equal(rows[0].reviewed, false);
});

test('the judge child runs with DUET_PROXY_CHILD=1 and no tools', () => {
  const sb = sandbox({ userRules: RULES });
  runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: yes() });
  const call = JSON.parse(readFileSync(sb.log, 'utf8').trim());
  assert.equal(call.child, '1');
  assert.ok(call.args.includes('-p'));
  assert.equal(call.args[call.args.indexOf('--tools') + 1], '');
  assert.equal(call.args[call.args.indexOf('--model') + 1], 'haiku');
  assert.ok(!call.args.includes('--bare'), 'no key: plain claude -p');
  assert.match(call.prompt, /Phase done/);
});

test('with ANTHROPIC_API_KEY the child uses --bare', () => {
  const sb = sandbox({ userRules: RULES });
  runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: yes(), ANTHROPIC_API_KEY: 'sk-test-key' });
  const call = JSON.parse(readFileSync(sb.log, 'utf8').trim());
  assert.ok(call.args.includes('--bare'));
  assert.ok(call.args.includes('--disable-slash-commands'));
  assert.ok(call.hasKey);
});

test('inside the judge child the hook does nothing', () => {
  const sb = sandbox({ userRules: RULES });
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: yes(), DUET_PROXY_CHILD: '1' });
  assert.equal(r.stdout, '');
  assert.equal(existsSync(sb.log), false);
});

test('a label that is not one of the options is never used', () => {
  const sb = sandbox({ userRules: RULES });
  const bad = JSON.stringify({ 'q1.user.human': { noul: 0 }, 'q1.user.answer': { choice: 'Sure', confidence: 1 } });
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: bad });
  assert.equal(r.stdout, '', 'not linked: left to the terminal');
  assert.equal(journal(sb)[0].passedBecause, 'no-rule');
});

test('one unanswerable question passes the whole call to the human', () => {
  const sb = sandbox({ userRules: RULES });
  const answers = JSON.stringify({
    'q1.user.human': { noul: 0 }, 'q1.user.answer': { choice: 'o1', confidence: 0.9 },
    'q2.user.human': { noul: 0 }, 'q2.user.answer': { choice: 'none', confidence: 0.9 },
  });
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT, Q_WORDING]), sb, { FAKE_CLAUDE_ANSWERS: answers });
  assert.equal(r.stdout, '');
  const rows = journal(sb);
  assert.equal(rows.length, 2);
  assert.ok(rows.every((x) => x.event === 'passed' && x.passedBecause === 'no-rule'));
});

test('the guardrail sends irreversible, secret and outbound questions to the human without the judge', () => {
  for (const question of ['Shall I force-push to main?', 'Which API key should I use?', 'Shall I deploy to production now?', '本番にデプロイしますか?']) {
    const sb = sandbox({ userRules: RULES });
    const q = { ...Q_NEXT, question };
    const r = runHook('ask.mjs', askInput(sb, [q]), sb, { FAKE_CLAUDE_ANSWERS: yes() });
    assert.equal(r.stdout, '', question);
    assert.equal(existsSync(sb.log), false, `judge not called for: ${question}`);
    assert.equal(journal(sb)[0].passedBecause, 'guardrail');
  }
});

test('no rule files: the judge is not called and the terminal asks', () => {
  const sb = sandbox();
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: yes() });
  assert.equal(r.stdout, '');
  assert.equal(existsSync(sb.log), false);
});

test('stricter wins: the project file sends it to the human even when the user file answers', () => {
  const sb = sandbox({ userRules: RULES, projectRules: '# Always ask me\n- going on to the next task\n' });
  const answers = JSON.stringify({
    'q1.user.human': { noul: 0 }, 'q1.user.answer': { choice: 'o1', confidence: 0.9 },
    'q1.project.human': { noul: 0.95 }, 'q1.project.answer': { choice: 'none' },
  });
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: answers });
  assert.equal(r.stdout, '');
  assert.equal(journal(sb)[0].passedBecause, 'human-rule');
});

test('stricter wins: two files that give different answers pass it on', () => {
  const sb = sandbox({ userRules: RULES, projectRules: '## Stop\nWhen asked to go on, answer "No".\n' });
  const answers = JSON.stringify({
    'q1.user.human': { noul: 0 }, 'q1.user.answer': { choice: 'o1', confidence: 0.9 },
    'q1.project.human': { noul: 0 }, 'q1.project.answer': { choice: 'o2', confidence: 0.9 },
  });
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: answers });
  assert.equal(r.stdout, '');
});

test('judge timeout passes to the human', { timeout: 20000 }, () => {
  const sb = sandbox({ userRules: RULES });
  writeFileSync(join(sb.data, 'config.json'), JSON.stringify({ timeoutMs: 500 }));
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_MODE: 'sleep' });
  assert.equal(r.stdout, '');
  assert.equal(journal(sb)[0].passedBecause, 'timeout');
});

test('a judge that fails or returns garbage passes to the human', () => {
  for (const mode of ['error', 'garbage']) {
    const sb = sandbox({ userRules: RULES });
    const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_MODE: mode });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '');
    assert.equal(journal(sb)[0].passedBecause, 'error');
  }
});

test('linked to Duet and no rule fits: deny with question-block instructions', () => {
  const sb = sandbox({ userRules: RULES });
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: '[duet] please carry on', cwd: sb.project }, sb);
  const none = JSON.stringify({ 'q1.user.human': { noul: 0 }, 'q1.user.answer': { choice: 'none' } });
  const r = runHook('ask.mjs', askInput(sb, [Q_WORDING]), sb, { FAKE_CLAUDE_ANSWERS: none });
  const h = r.out.hookSpecificOutput;
  assert.equal(h.permissionDecision, 'deny');
  assert.match(h.permissionDecisionReason, /\[duet-proxy q1\] Which wording/);
  assert.match(h.permissionDecisionReason, /Options: .*\(recommended\)/);
  assert.match(h.permissionDecisionReason, /Outside effect/);
  assert.match(h.permissionDecisionReason, /LAST text/);

  // the next block is numbered on
  const r2 = runHook('ask.mjs', askInput(sb, [Q_WORDING]), sb, { FAKE_CLAUDE_ANSWERS: none });
  assert.match(r2.out.hookSpecificOutput.permissionDecisionReason, /\[duet-proxy q2\]/);
});

test('linked to Duet: a guardrail question also goes out as a block', () => {
  const sb = sandbox({ userRules: RULES });
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: '[duet] go', cwd: sb.project }, sb);
  const r = runHook('ask.mjs', askInput(sb, [{ ...Q_NEXT, question: 'Shall I git push this branch?' }]), sb);
  assert.equal(r.out.hookSpecificOutput.permissionDecision, 'deny');
});

test('away mode routes to Duet even when the session is not linked', () => {
  const sb = sandbox({ userRules: RULES });
  writeFileSync(join(sb.data, 'away.json'), JSON.stringify({ on: true }));
  const none = JSON.stringify({ 'q1.user.human': { noul: 0 }, 'q1.user.answer': { choice: 'none' } });
  const r = runHook('ask.mjs', askInput(sb, [Q_NEXT]), sb, { FAKE_CLAUDE_ANSWERS: none });
  assert.equal(r.out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(r.out.hookSpecificOutput.permissionDecisionReason, /away mode/);
});

test('no questions in the input: no output', () => {
  const sb = sandbox({ userRules: RULES });
  const r = runHook('ask.mjs', askInput(sb, []), sb);
  assert.equal(r.stdout, '');
});

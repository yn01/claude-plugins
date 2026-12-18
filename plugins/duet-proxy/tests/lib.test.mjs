// lib: guardrail, judge halves, journal, review.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { guardrail } from '../lib/policy.mjs';
import { buildQuestions, decide, extractJson, childArgs, childEnv, judge } from '../lib/judge.mjs';
import { appendJournal, lastAnswerFrom, markReviewed, readJournal } from '../lib/journal.mjs';
import { listAnswers, render } from '../scripts/review.mjs';
import { versionOk } from '../scripts/doctor.mjs';
import { Q_NEXT, Q_WORDING } from './helpers.mjs';

const RULES = [{ source: 'user', text: '## Phase done\nanswer Yes' }, { source: 'project', text: '## x' }];

test('guardrail passes ordinary questions', () => {
  assert.equal(guardrail(Q_NEXT), null);
  assert.equal(guardrail(Q_WORDING), null);
  assert.equal(guardrail({ question: 'Which test runner, node:test or vitest?', options: [{ label: 'node:test' }, { label: 'vitest' }] }), null);
});

test('guardrail catches by option text too', () => {
  assert.equal(guardrail({ question: 'How next?', options: [{ label: 'Merge the PR' }, { label: 'Wait' }] }), 'leaves-machine');
  assert.equal(guardrail({ question: 'ファイルを削除しますか?', options: [] }), 'irreversible');
  assert.equal(guardrail({ question: 'Paste your password here?', options: [] }), 'secret');
});

test('buildQuestions: a yes/no and a choice per question and rules file', () => {
  const { state, questions } = buildQuestions([Q_NEXT], RULES);
  assert.deepEqual(Object.keys(questions).sort(), ['q1.project.answer', 'q1.project.human', 'q1.user.answer', 'q1.user.human']);
  assert.equal(questions['q1.user.human'].type, 'noul');
  assert.equal(questions['q1.user.answer'].type, 'choice');
  assert.deepEqual(Object.keys(questions['q1.user.answer'].criteria), ['o1', 'o2', 'none']);
  assert.match(state, /Shall I go on/);
  assert.match(state, /<rules source="user">/);
});

test('decide', () => {
  const one = [{ source: 'user', text: 'r' }];
  assert.deepEqual(decide([Q_NEXT], one, { 'q1.user.answer': { choice: 'o2', rule: '## R', reason: 'why' } }),
    [{ label: 'No', rule: 'R', reason: 'why', source: 'user' }]);
  assert.equal(decide([Q_NEXT], one, { 'q1.user.answer': { choice: 'o3' } })[0].pass, 'no-rule');
  assert.equal(decide([Q_NEXT], one, { 'q1.user.answer': { choice: 'o1', confidence: 0.3 } })[0].pass, 'no-rule');
  assert.equal(decide([Q_NEXT], one, {})[0].pass, 'no-rule');
  assert.equal(decide([Q_NEXT], one, { 'q1.user.human': { noul: 0.7 }, 'q1.user.answer': { choice: 'o1' } })[0].pass, 'human-rule');
});

test('judge with a swapped-in ask() of the same shape (e.g. a System One backend)', async () => {
  let seen;
  const askFn = async (req) => {
    seen = req;
    return { ok: true, answers: { 'q1.user.answer': { choice: 'o1', confidence: 0.8 } }, latencyMs: 5 };
  };
  const res = await judge([Q_NEXT], [RULES[0]], { askFn, env: {} });
  assert.equal(res.ok, true);
  assert.equal(res.results[0].label, 'Yes');
  assert.ok(seen.state && seen.questions);
  assert.deepEqual(await judge([Q_NEXT], [RULES[0]], { askFn: async () => ({ ok: false, reason: 'timeout' }), env: {} }),
    { ok: false, reason: 'timeout', latencyMs: undefined });
  assert.equal((await judge([Q_NEXT], [RULES[0]], { askFn, env: { DUET_PROXY_CHILD: '1' } })).reason, 'child');
});

test('extractJson, childArgs, childEnv', () => {
  assert.deepEqual(extractJson('x ```json\n{"answers":{}}\n``` y'), { answers: {} });
  assert.equal(extractJson('nothing'), null);
  assert.ok(childArgs('haiku', true).includes('--bare'));
  assert.ok(!childArgs('haiku', false).includes('--bare'));
  const key = 'sk-ant-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
  assert.equal(childEnv({ ANTHROPIC_API_KEY: key }, { customApiKeyResponses: { rejected: [key.slice(-20)] } }).ANTHROPIC_API_KEY, undefined);
  assert.equal(childEnv({ ANTHROPIC_API_KEY: key }, null).ANTHROPIC_API_KEY, key);
  assert.equal(childEnv({}, null).DUET_PROXY_CHILD, '1');
});

test('journal: lastAnswerFrom, markReviewed, review listing', () => {
  const p = join(mkdtempSync(join(tmpdir(), 'dp-j-')), 'journal.jsonl');
  assert.deepEqual(lastAnswerFrom(p, 's'), { by: null, at: null });
  appendJournal(p, { sessionId: 's', event: 'passed', question: 'a' });
  appendJournal(p, { sessionId: 's', event: 'answered', question: 'b', answer: 'Yes', rule: 'R', reviewed: false });
  appendJournal(p, { sessionId: 'other', event: 'passed', question: 'c' });
  assert.equal(lastAnswerFrom(p, 's').by, 'hook');
  assert.equal(lastAnswerFrom(p, 'other').by, 'human');
  const list = listAnswers(readJournal(p));
  assert.equal(list.length, 1);
  assert.match(render(list), /R  b → Yes/);
  assert.equal(markReviewed(p), 1);
  assert.equal(listAnswers(readJournal(p)).length, 0);
  assert.equal(listAnswers(readJournal(p), { all: true }).length, 1);
  writeFileSync(p, readFileSync(p, 'utf8') + '{torn\n');
  assert.equal(readJournal(p).length, 3);
});

test('versionOk', () => {
  assert.equal(versionOk('2.1.345 (Claude Code)'), true);
  assert.equal(versionOk('2.1.400'), true);
  assert.equal(versionOk('2.2.0'), true);
  assert.equal(versionOk('2.1.311 (Claude Code)'), false);
  assert.equal(versionOk(''), false);
});

// hooks/prompt.mjs: Duet link by [duet] tag, or by fromConnector in the transcript.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runHook, sandbox } from './helpers.mjs';
import { hasTag, newestFromConnector } from '../hooks/prompt.mjs';

const session = (sb) => JSON.parse(readFileSync(join(sb.data, 'sessions', 'sess-1.json'), 'utf8'));

test('hasTag', () => {
  assert.equal(hasTag('[duet] go on'), true);
  assert.equal(hasTag('  [DUET] go on'), true);
  assert.equal(hasTag('go on [duet]'), false);
  assert.equal(hasTag(undefined), false);
});

test('[duet] links, a typed prompt unlinks', () => {
  const sb = sandbox();
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: '[duet] A' }, sb);
  assert.equal(session(sb).linked, true);
  assert.equal(session(sb).linkedBy, 'tag');
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: 'I am back' }, sb);
  assert.equal(session(sb).linked, false);
});

test('fromConnector on the newest user row links without the tag', () => {
  const sb = sandbox();
  const t = join(sb.base, 't.jsonl');
  writeFileSync(t, [
    { type: 'user', message: { role: 'user', content: 'typed long ago' } },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'ok' }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', content: 'x' }] } },
    { type: 'user', fromConnector: true, textNotTyped: true, message: { role: 'user', content: 'from Duet' } },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n');
  assert.equal(newestFromConnector(t), true);
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: 'from Duet', transcript_path: t }, sb);
  assert.equal(session(sb).linked, true);
  assert.equal(session(sb).linkedBy, 'fromConnector');
});

test('newest prompt row typed: not from a connector', () => {
  const sb = sandbox();
  const t = join(sb.base, 't.jsonl');
  writeFileSync(t, [
    { type: 'user', fromConnector: true, message: { content: 'from Duet' } },
    { type: 'user', message: { content: [{ type: 'text', text: 'typed' }] } },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n');
  assert.equal(newestFromConnector(t), false);
  assert.equal(newestFromConnector(join(sb.base, 'missing.jsonl')), false);
});

test('a typed prompt not yet in the transcript unlinks', () => {
  // 2026-12-19: the hook read the transcript before the typed row was written,
  // so the newest prompt row was the earlier Duet message.
  const sb = sandbox();
  const t = join(sb.base, 't.jsonl');
  writeFileSync(t, [
    { type: 'user', fromConnector: true, textNotTyped: true, message: { content: '[duet] ask me again' } },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'done' }] } },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n');
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: '[duet] go' }, sb);
  assert.equal(session(sb).linked, true);
  assert.equal(newestFromConnector(t, 'hello'), false);
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: 'hello', transcript_path: t }, sb);
  assert.equal(session(sb).linked, false);
  assert.equal(session(sb).linkedBy, null);
});

test('the answer after an open block is journaled as relayed', () => {
  const sb = sandbox({ userRules: 'x' });
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: '[duet] go' }, sb);
  runHook('ask.mjs', { session_id: 'sess-1', cwd: sb.project, tool_input: { questions: [
    { question: 'Shall I send the email?', header: 'Send', options: [{ label: 'Yes' }, { label: 'No' }] }] } }, sb);
  runHook('prompt.mjs', { session_id: 'sess-1', prompt: '[duet] q1: No' }, sb);
  const rows = readFileSync(join(sb.data, 'journal.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const relayed = rows.find((r) => r.event === 'relayed');
  assert.equal(relayed.by, 'duet-tap');
  assert.equal(relayed.answer, 'q1: No');
  assert.equal(session(sb).openBlock, null);
});

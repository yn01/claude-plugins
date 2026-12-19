#!/usr/bin/env node
// duet-proxy — UserPromptSubmit: is this session linked to Claude Duet?
//
// Primary: the Duet skill starts every message to a session with "[duet]".
// Secondary: the transcript's newest user row carries fromConnector: true
//   (undocumented) and its text is this prompt. The row is not always written
//   before this hook runs, so a row with other text is an older prompt and
//   does not count.
// A prompt with neither was typed by the user: the session is unlinked.
// When a linked prompt follows an open question block, it is the user's tap
// relayed by Duet, and is journaled as 'relayed'.

import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { appendJournal } from '../lib/journal.mjs';
import { isChild, readInput } from '../lib/io.mjs';
import { dataDir, journalPath } from '../lib/paths.mjs';
import { readSession, writeSession } from '../lib/state.mjs';

export const TAG = '[duet]';

export function hasTag(prompt) {
  return typeof prompt === 'string' && prompt.trimStart().toLowerCase().startsWith(TAG);
}

function tailLines(path, bytes = 128 * 1024) {
  let fd;
  try {
    fd = openSync(path, 'r');
    const size = fstatSync(fd).size;
    const start = Math.max(0, size - bytes);
    const buf = Buffer.alloc(size - start);
    readSync(fd, buf, 0, buf.length, start);
    const lines = buf.toString('utf8').split('\n');
    if (start > 0) lines.shift();
    return lines;
  } catch {
    return [];
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function isPromptRow(row) {
  if (row?.type !== 'user' || row.isMeta) return false;
  const c = row.message?.content;
  if (typeof c === 'string') return true;
  return Array.isArray(c) && c.some((b) => b?.type === 'text') && !c.some((b) => b?.type === 'tool_result');
}

function rowText(row) {
  const c = row.message?.content;
  if (typeof c === 'string') return c;
  return c.filter((b) => b?.type === 'text').map((b) => b.text).join('\n');
}

const norm = (s) => String(s ?? '').trim();

/**
 * True when the newest user prompt row of the transcript came from a connector
 * and, when `prompt` is given, holds that same text.
 */
export function newestFromConnector(transcriptPath, prompt) {
  if (!transcriptPath) return false;
  const lines = tailLines(transcriptPath);
  for (let i = lines.length - 1; i >= 0; i--) {
    let row;
    try {
      row = JSON.parse(lines[i]);
    } catch {
      continue;
    }
    if (!isPromptRow(row)) continue;
    if (row.fromConnector !== true) return false;
    return prompt === undefined || norm(rowText(row)) === norm(prompt);
  }
  return false;
}

export function onPrompt(input, { dir = dataDir(), now = new Date() } = {}) {
  const tagged = hasTag(input?.prompt);
  const linked = tagged || newestFromConnector(input?.transcript_path, input?.prompt);
  const session = readSession(dir, input?.session_id);

  if (session.openBlock) {
    appendJournal(journalPath(dir), {
      sessionId: input.session_id, event: 'relayed',
      question: session.openBlock.questions.join(' / '),
      answer: String(input.prompt ?? '').replace(/^\s*\[duet\]\s*/i, '').slice(0, 500),
      by: linked ? 'duet-tap' : 'human',
    }, now);
  }
  writeSession(dir, input?.session_id, {
    ...session,
    linked,
    linkedBy: linked ? (tagged ? 'tag' : 'fromConnector') : null,
    lastPromptAt: now.toISOString(),
    openBlock: null,
  });
  return { linked };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!isChild()) {
    try {
      onPrompt(readInput());
    } catch {
      // never block a prompt
    }
  }
  process.exit(0);
}

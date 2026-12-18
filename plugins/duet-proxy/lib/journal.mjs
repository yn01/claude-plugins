// duet-proxy — the journal: one JSONL row per question event.
//
// On screen a hook answer looks exactly like the user's own ("User answered
// Claude's questions"), so this file is the only record of what the hook
// answered. Writing is best-effort: a full disk must not stop work.
//
// interface JournalRow {
//   at: string; sessionId: string
//   event: 'answered' | 'passed' | 'relayed' | 'guarded'
//   question: string; answer?: string
//   by?: 'hook' | 'duet-tap' | 'human'
//   rule?: string; reason?: string; source?: 'user' | 'project'
//   passedBecause?: 'guardrail' | 'human-rule' | 'no-rule' | 'timeout' | 'error'
//   reviewed?: boolean
// }

import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync, openSync, readSync, fstatSync, closeSync } from 'node:fs';
import { dirname } from 'node:path';

export function appendJournal(path, row, now = new Date()) {
  if (!path) return;
  try {
    mkdirSync(dirname(path), { recursive: true });
    appendFileSync(path, JSON.stringify({ at: now.toISOString(), ...row }) + '\n', 'utf8');
  } catch {
    // ignored on purpose
  }
}

function parseLines(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      // a torn line is skipped
    }
  }
  return rows;
}

export function readJournal(path) {
  try {
    return parseLines(readFileSync(path, 'utf8'));
  } catch {
    return [];
  }
}

/** The last `bytes` of the journal, parsed. Hooks read only the tail. */
export function readTail(path, bytes = 256 * 1024) {
  let fd;
  try {
    fd = openSync(path, 'r');
    const size = fstatSync(fd).size;
    const start = Math.max(0, size - bytes);
    const buf = Buffer.alloc(size - start);
    readSync(fd, buf, 0, buf.length, start);
    let text = buf.toString('utf8');
    if (start > 0) text = text.slice(text.indexOf('\n') + 1);
    return parseLines(text);
  } catch {
    return [];
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

/**
 * Who answered the session's latest question: 'hook' when the newest answered
 * or passed row of the session is a hook answer, 'human' when it was passed on,
 * null when the session has none. Returns { by, at }.
 */
export function lastAnswerFrom(path, sessionId) {
  const rows = readTail(path);
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (r.sessionId !== sessionId) continue;
    if (r.event === 'answered') return { by: 'hook', at: r.at };
    if (r.event === 'passed' || r.event === 'relayed') return { by: 'human', at: r.at };
  }
  return { by: null, at: null };
}

/** Rewrite the journal with every hook answer marked reviewed. Returns how many changed. */
export function markReviewed(path, pick = () => true) {
  const rows = readJournal(path);
  let n = 0;
  for (const r of rows) {
    if (r.event === 'answered' && !r.reviewed && pick(r)) {
      r.reviewed = true;
      n++;
    }
  }
  if (n) {
    const tmp = `${path}.tmp-${process.pid}`;
    writeFileSync(tmp, rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');
    renameSync(tmp, path);
  }
  return n;
}

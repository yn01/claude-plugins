// duet-proxy — small state files in the plugin data directory.
//
//   sessions/<session_id>.json  { linked, linkedBy, lastPromptAt, blocks, openBlock }
//   away.json                   { on, since }
//
// Away mode is global: it says the user is away from every terminal.

import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(path, value) {
  try {
    mkdirSync(join(path, '..'), { recursive: true });
    const tmp = `${path}.tmp-${process.pid}`;
    writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8');
    renameSync(tmp, path);
  } catch {
    // best-effort
  }
}

function safeId(id) {
  return String(id || 'unknown').replace(/[^A-Za-z0-9_-]/g, '_');
}

export function sessionPath(dir, sessionId) {
  return join(dir, 'sessions', `${safeId(sessionId)}.json`);
}

export function readSession(dir, sessionId) {
  return readJson(sessionPath(dir, sessionId), { linked: false, blocks: 0 });
}

export function writeSession(dir, sessionId, state) {
  writeJson(sessionPath(dir, sessionId), state);
}

export function readAway(dir) {
  return readJson(join(dir, 'away.json'), { on: false });
}

export function writeAway(dir, on, now = new Date()) {
  writeJson(join(dir, 'away.json'), on ? { on: true, since: now.toISOString() } : { on: false });
}

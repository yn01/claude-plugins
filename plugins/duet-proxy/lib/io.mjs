// duet-proxy — hook plumbing: read the event from stdin, write one JSON answer.

import { readFileSync } from 'node:fs';

export function readInput() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

/** True in the `claude -p` child that judge.mjs starts: its hooks must do nothing. */
export function isChild(env = process.env) {
  return Boolean(env.DUET_PROXY_CHILD);
}

export function emit(obj) {
  if (obj) process.stdout.write(JSON.stringify(obj));
}

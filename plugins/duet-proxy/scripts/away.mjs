#!/usr/bin/env node
// duet-proxy — away mode: on | off | status (default status).
// While it is on, a question no rule answers is routed to Claude Duet as a
// question block even in a session Duet has not messaged.

import { dataDir } from '../lib/paths.mjs';
import { readAway, writeAway } from '../lib/state.mjs';

const dir = dataDir();
const arg = (process.argv[2] || 'status').toLowerCase();
if (arg === 'on') writeAway(dir, true);
else if (arg === 'off') writeAway(dir, false);
else if (arg !== 'status') {
  console.log('Usage: away.mjs on | off | status');
  process.exit(1);
}
const a = readAway(dir);
console.log(a.on ? `Away mode is ON (since ${a.since}).` : 'Away mode is OFF.');

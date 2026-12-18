#!/usr/bin/env node
// Test double for `claude -p ... --output-format json`.
// FAKE_CLAUDE_MODE: answer (default) | sleep | error | garbage
// FAKE_CLAUDE_ANSWERS: the JSON object returned as {"answers": ...}
// FAKE_CLAUDE_LOG: file to append { args, env flags, prompt } to
import { appendFileSync, readFileSync } from 'node:fs';
const prompt = readFileSync(0, 'utf8');
const mode = process.env.FAKE_CLAUDE_MODE || 'answer';
if (process.env.FAKE_CLAUDE_LOG) {
  appendFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify({
    args: process.argv.slice(2), child: process.env.DUET_PROXY_CHILD, hasKey: Boolean(process.env.ANTHROPIC_API_KEY), prompt,
  }) + '\n');
}
if (mode === 'sleep') setTimeout(() => {}, 60000);
else if (mode === 'error') process.exit(1);
else if (mode === 'garbage') process.stdout.write('not json');
else {
  const answers = process.env.FAKE_CLAUDE_ANSWERS || '{}';
  process.stdout.write(JSON.stringify({ type: 'result', is_error: false, total_cost_usd: 0.0001,
    result: 'Here you go:\n```json\n{"answers": ' + answers + '}\n```' }));
}

#!/usr/bin/env node
// duet-proxy — SessionStart: tell Claude how questions are handled, briefly,
// and only when it matters (rules exist, or away mode is on). The full block
// format arrives with the deny reason when a question is routed to Duet.

import { fileURLToPath } from 'node:url';
import { emit, isChild, readInput } from '../lib/io.mjs';
import { dataDir } from '../lib/paths.mjs';
import { loadRules } from '../lib/rules.mjs';
import { readAway } from '../lib/state.mjs';

export function sessionContext(input, { dir = dataDir() } = {}) {
  const rules = loadRules(input?.cwd || process.env.CLAUDE_PROJECT_DIR);
  const away = readAway(dir).on;
  if (!rules.length && !away) return null;
  const lines = [
    'duet-proxy is active: when you use AskUserQuestion, a hook may answer from the user\'s own rules before the user sees it.',
    'Ask with AskUserQuestion (not in plain text) so the rules can apply, give each option a clear label, and mark the one you recommend with "(Recommended)".',
    'If the call is denied with duet-proxy instructions, follow them: write the question block(s) as the last text of your turn and stop.',
  ];
  if (away) lines.push('Away mode is on: the user is not at the terminal, so unanswered questions go to Claude Duet as question blocks.');
  return { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: lines.join('\n') } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!isChild()) {
    try {
      emit(sessionContext(readInput()));
    } catch {
      // silent
    }
  }
  process.exit(0);
}

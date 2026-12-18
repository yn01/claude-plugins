#!/usr/bin/env node
// duet-proxy — PreToolUse on Bash / Write / Edit: after the hook (not a person)
// answered the last question, an irreversible call needs the human's approval.
// The result is 'ask', never 'allow': this hook only ever adds a check.

import { fileURLToPath } from 'node:url';
import { appendJournal, lastAnswerFrom } from '../lib/journal.mjs';
import { emit, isChild, readInput } from '../lib/io.mjs';
import { isIrreversible } from '../lib/irreversible.mjs';
import { dataDir, journalPath } from '../lib/paths.mjs';
import { readSession } from '../lib/state.mjs';

export function guard(input, { dir = dataDir() } = {}) {
  const why = isIrreversible(input?.tool_name, input?.tool_input, input?.cwd || process.env.CLAUDE_PROJECT_DIR);
  if (!why) return null;

  const journal = journalPath(dir);
  const last = lastAnswerFrom(journal, input.session_id);
  if (last.by !== 'hook') return null;
  // A prompt from the user after the hook's answer means a person is back in the loop.
  const { lastPromptAt } = readSession(dir, input.session_id);
  if (lastPromptAt && lastPromptAt > last.at) return null;

  const what = input.tool_name === 'Bash' ? String(input.tool_input?.command ?? '') : String(input.tool_input?.file_path ?? '');
  appendJournal(journal, { sessionId: input.session_id, event: 'guarded', question: `${input.tool_name}: ${what.slice(0, 300)}`, reason: why });
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason:
        `duet-proxy: the last question was answered by the hook, not by you. This call cannot be taken back (${why}), so it needs your approval.`,
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!isChild()) {
    try {
      emit(guard(readInput()));
    } catch {
      // fail open: normal permission rules apply
    }
  }
  process.exit(0);
}

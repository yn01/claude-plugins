#!/usr/bin/env node
// duet-proxy — PreToolUse on AskUserQuestion: answer first, from the user's rules.
//
// Order, per question: guardrail (code) -> judge (the user's rules) -> answer.
// One question that cannot be answered passes the WHOLE call to the human:
//   - session linked to Duet (or away mode on): deny, and tell Claude to write
//     question blocks as the last text of the turn, for Duet to relay;
//   - otherwise: no output, so the terminal asks as usual.
// Only a label that is one of the question's options is ever returned.

import { fileURLToPath } from 'node:url';
import { appendJournal } from '../lib/journal.mjs';
import { blockInstructions } from '../lib/block.mjs';
import { loadConfig } from '../lib/config.mjs';
import { emit, isChild, readInput } from '../lib/io.mjs';
import { judge } from '../lib/judge.mjs';
import { dataDir, journalPath } from '../lib/paths.mjs';
import { guardrail } from '../lib/policy.mjs';
import { loadRules } from '../lib/rules.mjs';
import { readAway, readSession, writeSession } from '../lib/state.mjs';

function passToHuman(input, items, because, ctx) {
  const { dir, journal } = ctx;
  for (const q of items) {
    appendJournal(journal, { sessionId: input.session_id, event: 'passed', question: q.question, passedBecause: because });
  }
  const session = readSession(dir, input.session_id);
  const away = readAway(dir).on;
  if (!session.linked && !away) return null; // the terminal asks, as today

  const first = (session.blocks ?? 0) + 1;
  writeSession(dir, input.session_id, {
    ...session,
    blocks: first + items.length - 1,
    openBlock: { numbers: items.map((_, i) => first + i), questions: items.map((q) => q.question) },
  });
  const why = session.linked ? null : 'away mode is on';
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: blockInstructions(items, first, why),
    },
  };
}

export async function answerFirst(input, { dir = dataDir(), judgeFn = judge, config } = {}) {
  const items = Array.isArray(input?.tool_input?.questions) ? input.tool_input.questions : [];
  if (!items.length) return null;
  const ctx = { dir, journal: journalPath(dir) };

  for (const q of items) {
    if (guardrail(q)) return passToHuman(input, items, 'guardrail', ctx);
  }

  const rules = loadRules(input.cwd || process.env.CLAUDE_PROJECT_DIR);
  if (!rules.length) return passToHuman(input, items, 'no-rule', ctx);

  const cfg = config ?? loadConfig(dir);
  const res = await judgeFn(items, rules, { model: cfg.model, timeoutMs: cfg.timeoutMs });
  if (!res.ok) return passToHuman(input, items, res.reason === 'timeout' ? 'timeout' : 'error', ctx);

  const answered = [];
  for (let i = 0; i < items.length; i++) {
    const r = res.results[i];
    const q = items[i];
    if (!r || r.pass || !(q.options ?? []).some((o) => o.label === r.label)) {
      return passToHuman(input, items, r?.pass === 'human-rule' ? 'human-rule' : 'no-rule', ctx);
    }
    answered.push([q, r]);
  }

  for (const [q, r] of answered) {
    appendJournal(ctx.journal, { sessionId: input.session_id, event: 'answered', question: q.question,
      answer: r.label, by: 'hook', rule: r.rule, reason: r.reason, source: r.source, reviewed: false });
  }
  const summary = answered.map(([q, r]) => `${r.rule ? `rule "${r.rule}"` : 'a rule'}: ${q.question} → ${r.label}`).join('; ');
  return {
    systemMessage: `duet-proxy answered from your rules: ${summary} (see /duet-proxy:review)`,
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow',
      permissionDecisionReason: `duet-proxy answered from the user's rules: ${summary}`,
      updatedInput: { ...input.tool_input, answers: Object.fromEntries(answered.map(([q, r]) => [q.question, r.label])) },
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!isChild()) {
    try {
      emit(await answerFirst(readInput()));
    } catch {
      // fail open: the terminal asks as usual
    }
  }
  process.exit(0);
}

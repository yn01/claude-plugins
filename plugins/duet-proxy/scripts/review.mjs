#!/usr/bin/env node
// duet-proxy — list the questions the hook answered for you.
//
//   review.mjs            unreviewed hook answers, numbered (all sessions)
//   review.mjs --all      every hook answer, reviewed ones too
//   review.mjs --show N   details of item N in the last listing
//   review.mjs --ok       mark every listed answer reviewed

import { readJournal, markReviewed } from '../lib/journal.mjs';
import { fileURLToPath } from 'node:url';
import { journalPath } from '../lib/paths.mjs';

export function listAnswers(rows, { all = false } = {}) {
  return rows.filter((r) => r.event === 'answered' && (all || !r.reviewed));
}

export function render(list, { all = false } = {}) {
  if (!list.length) return all ? 'The hook has not answered any question yet.' : 'No unreviewed hook answers.';
  const out = [`Questions the hook answered for you: ${list.length}${all ? '' : ' (unreviewed)'}`, ''];
  list.forEach((r, i) => {
    out.push(`${i + 1}  ${r.at?.slice(0, 16).replace('T', ' ') ?? ''}  ${r.rule || '(rule)'}  ${r.question} → ${r.answer}`);
  });
  out.push('', 'Ask for a number to see details; say "ok" to mark them all reviewed.');
  return out.join('\n');
}

export function detail(r) {
  return [
    `question  ${r.question}`,
    `answer    ${r.answer}`,
    `rule      ${r.rule || '-'} (${r.source || '?'} rules)`,
    `reason    ${r.reason || '-'}`,
    `when      ${r.at}`,
    `session   ${r.sessionId}`,
    `reviewed  ${r.reviewed ? 'yes' : 'no'}`,
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const path = journalPath();
  const all = args.includes('--all');
  const list = listAnswers(readJournal(path), { all });
  if (args.includes('--ok')) {
    const ids = new Set(list.map((r) => `${r.at}|${r.sessionId}|${r.question}`));
    const n = markReviewed(path, (r) => ids.has(`${r.at}|${r.sessionId}|${r.question}`));
    console.log(`Marked ${n} hook answer(s) reviewed.`);
  } else if (args.includes('--show')) {
    const n = Number(args[args.indexOf('--show') + 1]);
    console.log(list[n - 1] ? detail(list[n - 1]) : `No item ${args[args.indexOf('--show') + 1]}.`);
  } else {
    console.log(render(list, { all }));
  }
}

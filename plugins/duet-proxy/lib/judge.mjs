// duet-proxy — does one of the user's rules answer this question?
//
// Two halves, so the backend can be swapped:
//
//   buildQuestions(items, rules) -> { state, questions }
//       The question list, in the System One shape:
//       { id: { type: 'noul' | 'choice', instructions, criteria? } }.
//   ask({ endpoint, apiKey, model, state, questions, timeoutMs })
//       -> { ok: true, answers, model, usage, latencyMs } | { ok: false, reason }
//       Never throws. The default backend is a `claude -p` child (Haiku).
//       Any backend with this shape can be passed to judge() instead, for
//       example a System One model behind an HTTP endpoint.
//   decide(items, rules, answers) -> one result per question.
//
// Answers read back:
//   noul   { noul: p }                         p = probability of "yes"
//   choice { choice: key, confidence?, rule?, reason? }
// `rule` and `reason` are optional extras; a backend without them still works.

import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const NONE = 'none';

function optionKey(j) {
  return `o${j + 1}`;
}

/** The yes/no and choice questions for every AskUserQuestion item and every rules file. */
export function buildQuestions(items, rules) {
  const lines = ['Claude Code (a coding assistant) wants to ask its user the questions below.', ''];
  items.forEach((q, i) => {
    lines.push(`Question q${i + 1}${q.header ? ` [${q.header}]` : ''}: ${q.question}`);
    (q.options ?? []).forEach((o, j) => {
      lines.push(`  ${optionKey(j)}: ${o.label}${o.description ? ` (${o.description})` : ''}`);
    });
    if (q.multiSelect) lines.push('  (several options may be chosen; pick the single one the rules give)');
    lines.push('');
  });
  for (const r of rules) {
    lines.push(`<rules source="${r.source}">`, r.text, '</rules>', '');
  }

  const questions = {};
  items.forEach((q, i) => {
    for (const r of rules) {
      const id = `q${i + 1}.${r.source}`;
      questions[`${id}.human`] = {
        type: 'noul',
        instructions:
          `Do the rules from source "${r.source}" say that question q${i + 1} must be left to the person ` +
          '(for example a list of things that always go to the human)? Yes only if a rule clearly covers it.',
      };
      const criteria = {};
      (q.options ?? []).forEach((o, j) => {
        criteria[optionKey(j)] = `The rules from source "${r.source}" clearly give "${o.label}" as the answer to q${i + 1}.`;
      });
      criteria[NONE] =
        `No rule from source "${r.source}" clearly answers q${i + 1}, or the rule's condition cannot be checked from what is written here.`;
      questions[`${id}.answer`] = {
        type: 'choice',
        instructions:
          `Which option do the rules from source "${r.source}" give for question q${i + 1}? ` +
          'Choose "none" unless a rule plainly fits this question and every condition the rule states is met by what is written in the question.',
        criteria,
      };
    }
  });
  return { state: lines.join('\n'), questions };
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * One result per item: { label, rule, reason, source } when the rules answer it,
 * else { pass: 'human-rule' | 'no-rule', reason }. Stricter wins: any source that
 * sends the question to the human, or two sources that disagree, pass it on.
 */
export function decide(items, rules, answers) {
  return items.map((q, i) => {
    const found = [];
    for (const r of rules) {
      const id = `q${i + 1}.${r.source}`;
      const h = answers?.[`${id}.human`]?.noul;
      if (isNum(h) && h >= 0.5) return { pass: 'human-rule', reason: `the ${r.source} rules send it to the human` };
      const a = answers?.[`${id}.answer`];
      if (typeof a?.choice !== 'string' || a.choice === NONE) continue;
      if (isNum(a.confidence) && a.confidence < 0.5) continue;
      const j = Number(a.choice.replace(/^o/, '')) - 1;
      const label = q.options?.[j]?.label;
      if (typeof label !== 'string' || a.choice !== optionKey(j)) continue; // not one of the options
      found.push({ label, rule: typeof a.rule === 'string' && a.rule.trim() ? a.rule.replace(/^#+\s*/, '').trim() : undefined,
        reason: typeof a.reason === 'string' ? a.reason : undefined, source: r.source });
    }
    if (!found.length) return { pass: 'no-rule', reason: 'no rule fits' };
    if (new Set(found.map((f) => f.label)).size > 1) return { pass: 'no-rule', reason: 'the rules disagree' };
    return found[0];
  });
}

// ── default backend: a `claude -p` child ─────────────────────────────────────

/**
 * The child's environment. `claude -p` uses ANTHROPIC_API_KEY even when the user
 * declined that key in interactive Claude Code; drop it then, so the child signs
 * in the way the user's own sessions do. Claude Code stores a declined key as its
 * last 20 characters.
 */
export function childEnv(env, claudeJson) {
  const out = { ...env, DUET_PROXY_CHILD: '1' };
  const key = env.ANTHROPIC_API_KEY;
  const rejected = claudeJson?.customApiKeyResponses?.rejected ?? [];
  if (key && rejected.includes(key.slice(-20))) delete out.ANTHROPIC_API_KEY;
  return out;
}

function readClaudeJson() {
  try {
    return JSON.parse(readFileSync(join(homedir(), '.claude.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** `--bare` needs an API key; without one the child signs in like the user's sessions. */
export function childArgs(model, bare) {
  const common = ['--strict-mcp-config', '--no-session-persistence', '--tools', '',
    '--model', model, '--output-format', 'json'];
  return bare
    ? ['-p', '--bare', '--disable-slash-commands', ...common]
    : ['-p', '--settings', '{"disableAllHooks":true}', ...common];
}

export function childPrompt(state, questions) {
  const spec = Object.entries(questions).map(([id, q]) => {
    if (q.type === 'noul') return `- ${id} (yes/no): ${q.instructions}\n  Reply {"noul": <probability of yes, 0..1>}.`;
    const keys = Object.entries(q.criteria ?? {}).map(([k, v]) => `    ${k}: ${v}`).join('\n');
    return `- ${id} (choice): ${q.instructions}\n${keys}\n  Reply {"choice": "<key>", "confidence": <0..1>, ` +
      '"rule": "<heading or first words of the rule used, or empty>", "reason": "<one short line>"}.';
  }).join('\n');
  return [
    'You check questions against a person\'s own written rules. Judge only from the rules and the question text.',
    'Never guess what the person would want beyond what the rules say. When in doubt, answer "none" or a low probability.',
    '',
    '<state>', state, '</state>',
    '',
    'Answer every id below.', spec,
    '',
    'Reply with one JSON object and nothing else: {"answers": {"<id>": {...}, ...}}',
  ].join('\n');
}

/** The JSON object inside the model's text, or null. */
export function extractJson(text) {
  if (typeof text !== 'string') return null;
  const s = text.indexOf('{');
  const e = text.lastIndexOf('}');
  if (s === -1 || e <= s) return null;
  try {
    return JSON.parse(text.slice(s, e + 1));
  } catch {
    return null;
  }
}

export function ask({ endpoint, apiKey, model = 'haiku', state, questions, timeoutMs = 20000, env = process.env }) {
  const bin = endpoint || env.DUET_PROXY_CLAUDE_BIN || 'claude';
  const childE = childEnv(env, readClaudeJson());
  if (apiKey) childE.ANTHROPIC_API_KEY = apiKey;
  const bare = Boolean(childE.ANTHROPIC_API_KEY);
  const startedAt = Date.now();

  return new Promise((resolve) => {
    let child;
    try {
      child = execFile(bin, childArgs(model, bare), {
        cwd: tmpdir(), env: childE, timeout: timeoutMs, killSignal: 'SIGKILL',
        maxBuffer: 4 * 1024 * 1024, encoding: 'utf8',
      }, (err, stdout) => {
        const latencyMs = Date.now() - startedAt;
        if (err) {
          const reason = err.killed || err.signal === 'SIGKILL' ? 'timeout' : err.code === 'ENOENT' ? 'no_claude' : 'child_failed';
          return resolve({ ok: false, reason, latencyMs });
        }
        let outer;
        try {
          outer = JSON.parse(stdout);
        } catch {
          return resolve({ ok: false, reason: 'bad_json', latencyMs });
        }
        if (outer?.is_error) return resolve({ ok: false, reason: 'child_error', latencyMs });
        const body = extractJson(outer?.result);
        if (!body || typeof body.answers !== 'object') return resolve({ ok: false, reason: 'bad_json', latencyMs });
        resolve({ ok: true, answers: body.answers, model, usage: { costUsd: outer.total_cost_usd }, latencyMs });
      });
      child.on('error', () => {});
      child.stdin?.on('error', () => {});
      child.stdin?.end(childPrompt(state, questions));
    } catch {
      resolve({ ok: false, reason: 'child_failed', latencyMs: Date.now() - startedAt });
    }
  });
}

/**
 * Judge every item. { ok: true, results, latencyMs } or { ok: false, reason }.
 * `askFn` defaults to the claude backend; pass another with the same shape.
 */
export async function judge(items, rules, { model, timeoutMs, askFn = ask, env = process.env } = {}) {
  if (env.DUET_PROXY_CHILD) return { ok: false, reason: 'child' };
  if (!rules.length) return { ok: false, reason: 'no_rules' };
  const { state, questions } = buildQuestions(items, rules);
  const res = await askFn({ model, state, questions, timeoutMs, env });
  if (!res?.ok) return { ok: false, reason: res?.reason ?? 'error', latencyMs: res?.latencyMs };
  return { ok: true, results: decide(items, rules, res.answers), latencyMs: res.latencyMs, usage: res.usage };
}

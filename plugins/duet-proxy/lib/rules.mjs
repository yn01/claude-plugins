// duet-proxy — the user's rules, in plain language.
//
// Two files, both optional:
//   <project>/.duet-proxy/rules.md   (this project)
//   ~/.claude/duet-proxy/rules.md    (every project)
// Both apply. They are judged separately and the stricter result wins (see
// decide() in judge.mjs): if either sends a question to the human, it goes to
// the human; if they give different answers, it goes to the human.

import { readFileSync } from 'node:fs';
import { projectRulesPath, userRulesPath } from './paths.mjs';

function read(path) {
  try {
    const text = readFileSync(path, 'utf8').trim();
    return text || null;
  } catch {
    return null;
  }
}

/** [{ source: 'user'|'project', path, text }] — only files that exist and are not empty. */
export function loadRules(cwd) {
  const out = [];
  const user = userRulesPath();
  const userText = read(user);
  if (userText) out.push({ source: 'user', path: user, text: userText });
  if (cwd) {
    const project = projectRulesPath(cwd);
    const projectText = read(project);
    if (projectText && project !== user) out.push({ source: 'project', path: project, text: projectText });
  }
  return out;
}

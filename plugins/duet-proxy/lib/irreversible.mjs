// duet-proxy — which tool calls cannot be taken back.
//
// Used by guard.mjs only after the hook (not a person) answered the last
// question: such a call then needs the human's approval in the terminal.

import { isAbsolute, relative, resolve, basename } from 'node:path';

const BASH = [
  [/\brm\s+(-[a-zA-Z]*[rRf][a-zA-Z]*\s+)+/, 'rm with -r/-f'],
  [/\bgit\s+push\b/, 'git push (leaves the machine)'],
  [/\bgit\s+reset\s+--hard\b/, 'git reset --hard'],
  [/\bgit\s+clean\s+-[a-zA-Z]*f/, 'git clean -f'],
  [/\bgit\s+branch\s+-D\b/, 'git branch -D'],
  [/\bgit\s+(checkout|restore)\s+(--\s+)?\.(\s|$)/, 'discard working-tree changes'],
  [/\bgit\s+stash\s+(drop|clear)\b/, 'git stash drop/clear'],
  [/\bgit\s+filter-(branch|repo)\b/, 'history rewrite'],
  [/\bgh\s+(pr\s+merge|release\s+create|repo\s+delete)\b/, 'gh merge/release/delete'],
  [/\b(npm|pnpm|yarn)\s+publish\b/, 'package publish'],
  [/\b(vercel|netlify|fly|firebase)\b.*\b(--prod|deploy)\b/, 'deploy'],
  [/\bterraform\s+(apply|destroy)\b/, 'terraform apply/destroy'],
  [/\bkubectl\s+(delete|apply)\b/, 'kubectl delete/apply'],
  [/\b(drop\s+(table|database|schema)|truncate\s+table)\b/i, 'SQL drop/truncate'],
  [/\bdd\s+if=|\bmkfs\b|\bshred\b/, 'disk overwrite'],
  [/\bcurl\b.*\s-(X\s*(POST|PUT|DELETE|PATCH)|d\b|-data)/, 'HTTP write request'],
];

const SECRET_FILE = /^(\.env(\..*)?|.*\.(pem|key|p12)|credentials(\.json)?|id_(rsa|ed25519))$/i;

/** A short reason when the call cannot be taken back, else null. */
export function isIrreversible(toolName, toolInput, projectDir) {
  if (toolName === 'Bash') {
    const cmd = String(toolInput?.command ?? '');
    for (const [re, why] of BASH) if (re.test(cmd)) return why;
    return null;
  }
  if (toolName === 'Write' || toolName === 'Edit' || toolName === 'MultiEdit') {
    const p = String(toolInput?.file_path ?? '');
    if (!p) return null;
    if (SECRET_FILE.test(basename(p))) return 'writes a secrets file';
    if (projectDir) {
      const rel = relative(resolve(projectDir), resolve(projectDir, p));
      if (rel.startsWith('..') || isAbsolute(rel)) return 'writes outside the project';
      if (rel === '.git' || rel.startsWith('.git/')) return 'writes inside .git';
    }
    return null;
  }
  return null;
}

#!/usr/bin/env node
// duet-proxy — show where the rule files are and what they say.
//   rules.mjs [projectDir]          show both files
//   rules.mjs --init project|user   create a starter file if none exists

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { projectRulesPath, userRulesPath } from '../lib/paths.mjs';

export const STARTER = `# Questions the hook may answer

## Phase done
When asked whether to go on to the next task or phase, and the changes so far stay inside the working tree, answer "Yes".

## Recommended option
When one option is marked "(Recommended)" and choosing it changes nothing outside this machine, choose that option.

# Always ask me
- Estimates, deadlines, prices
- Anything that publishes, sends, merges or deploys
`;

const args = process.argv.slice(2);
const cwd = args.find((a) => !a.startsWith('--') && a !== 'project' && a !== 'user') || process.env.CLAUDE_PROJECT_DIR || process.cwd();

if (args.includes('--init')) {
  const which = args[args.indexOf('--init') + 1] === 'user' ? 'user' : 'project';
  const path = which === 'user' ? userRulesPath() : projectRulesPath(cwd);
  if (existsSync(path)) {
    console.log(`${path} already exists; not changed.`);
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, STARTER, 'utf8');
    console.log(`Created ${path} with a starter set of rules. Edit it in your own words.`);
  }
} else {
  for (const [name, path] of [['user (every project)', userRulesPath()], ['project', projectRulesPath(cwd)]]) {
    console.log(`── ${name}: ${path}`);
    try {
      console.log(readFileSync(path, 'utf8').trim() || '(empty)');
    } catch {
      console.log('(no file)');
    }
    console.log('');
  }
  console.log('Both files apply. If either sends a question to you, or they give different answers, it comes to you.');
}

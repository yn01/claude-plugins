// duet-proxy — settings. Defaults are enough; <data dir>/config.json overrides.
//
//   { "model": "haiku", "timeoutMs": 20000 }

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dataDir } from './paths.mjs';

export const DEFAULTS = Object.freeze({ model: 'haiku', timeoutMs: 20000 });

export function loadConfig(dir = dataDir()) {
  let file = {};
  try {
    file = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8')) || {};
  } catch {
    // defaults
  }
  const cfg = { ...DEFAULTS };
  if (typeof file.model === 'string' && file.model) cfg.model = file.model;
  if (Number.isFinite(file.timeoutMs) && file.timeoutMs > 0) cfg.timeoutMs = file.timeoutMs;
  return cfg;
}

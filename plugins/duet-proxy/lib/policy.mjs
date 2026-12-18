// duet-proxy — the guardrail, in code, before any rule is read.
//
// A question that is about something irreversible, a secret, or something that
// leaves the machine always goes to the human. No rule can answer it. The
// patterns are deliberately broad: a false hit costs one tap, a miss could cost
// a force-push.

const PATTERNS = [
  ['irreversible', /\b(delet(e|ing|ion)|destroy|drop\s+(table|database|schema)|truncate|wipe|purge|overwrite|force[- ]?push|push\s+--force|reset\s+--hard|rm\s+-r|irreversibl[ey]|permanent(ly)?|cannot be undone)\b/i],
  ['irreversible', /(削除|消去|破棄|上書き|取り消せ|元に戻せ|強制プッシュ|完全に消)/],
  ['secret', /\b(passwords?|passphrase|secrets?|api[ _-]?keys?|access[ _-]?tokens?|tokens?|credentials?|private[ _-]?keys?|\.env)\b/i],
  ['secret', /(パスワード|秘密|シークレット|トークン|認証情報|秘密鍵|APIキー|API キー)/],
  ['leaves-machine', /\b(push(ed|ing)?\s+(to|the|it|this|changes|commits|branch)|git\s+push|deploy(ment|ing|ed)?|publish(ing|ed)?|release|ship\s+it|send(ing)?|e-?mail|post(ing)?\s+(to|on|a|the)|tweet|upload|merg(e|ing)\s+(the\s+)?(pr|pull\s+request|into\s+main|into\s+master|to\s+main)|open\s+(a\s+)?(pr|pull\s+request)|production|prod\b|payment|purchase|invoice)/i],
  ['leaves-machine', /(プッシュ|デプロイ|公開|送信|投稿|マージ|リリース|本番|アップロード|メール|支払|購入|PR を出|PRを出|プルリク)/],
];

function textOf(q) {
  const opts = (q?.options ?? []).map((o) => `${o?.label ?? ''} ${o?.description ?? ''}`).join('\n');
  return `${q?.header ?? ''}\n${q?.question ?? ''}\n${opts}`;
}

/** The guardrail kind that the question hits, or null. */
export function guardrail(q) {
  const text = textOf(q);
  for (const [kind, re] of PATTERNS) if (re.test(text)) return kind;
  return null;
}

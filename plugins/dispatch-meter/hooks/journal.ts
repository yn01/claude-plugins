// Pure helpers: parse the jev-dispatch journal and format what the meter shows.
// No `$`, no I/O: everything here is unit-tested in meter.test.tsx.

import type {
  DispatchMeterLaunch as Launch,
  DispatchMeterRow as Row,
  DispatchMeterTier as Tier,
} from '../types'

export const CAP = 200
// The journal is one file for every project; only its tail can hold this session.
const TAIL_CHARS = 400_000
const SPARK = '▁▂▃▄▅▆▇█'
const SPARK_LENGTH = 12

export const TIER_GLYPH: Record<Tier, string> = { light: '◦', standard: '●', deep: '◆' }
export const TIER_COLOR: Record<Tier, string> = {
  light: 'success',
  standard: 'suggestion',
  deep: 'merged',
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)
const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null
const tierOf = (v: unknown): Tier | null =>
  v === 'light' || v === 'standard' || v === 'deep' ? v : null

/** One journal line as a Row, or null for anything that is not a decision of `sessionId`. */
export function parseLine(line: string, sessionId: string): Row | null {
  // Cheap test first: most lines belong to other sessions.
  if (!line.includes(sessionId)) return null
  let raw: unknown
  try {
    raw = JSON.parse(line)
  } catch {
    return null
  }
  if (!isRecord(raw) || raw.session_id !== sessionId || str(raw.ts) === null) return null

  // Rows written before jev-dispatch 0.2.0 have no `hook`: they are prompt rows.
  const hook = raw.hook === undefined || raw.hook === 'prompt' ? 'prompt' : raw.hook
  if (hook !== 'prompt' && hook !== 'spawn') return null

  const reason = str(raw.reason) ?? 'unknown'
  // A subagent's hand-back is machine-made, not a prompt anyone wrote.
  if (reason === 'skip:system_message') return null

  const signals = isRecord(raw.signals) ? raw.signals : {}
  const direction = raw.direction === 'up' || raw.direction === 'down' ? raw.direction : null

  return {
    hook,
    ts: str(raw.ts) ?? '',
    mode: str(raw.mode) ?? '?',
    tier: tierOf(raw.tier),
    taskKind: str(signals.taskKind),
    difficulty: num(signals.difficulty),
    action: str(raw.action) ?? 'none',
    reason,
    head: str(hook === 'spawn' ? raw.descriptionHead : raw.promptHead) ?? '',
    subagentType: hook === 'spawn' ? (str(raw.subagentType) ?? 'general-purpose') : null,
    requestedModel: hook === 'spawn' ? str(raw.requestedModel) : null,
    routedModel: hook === 'spawn' ? str(raw.routedModel) : null,
    direction: hook === 'spawn' ? direction : null,
  }
}

/** This session's decisions, oldest first, at most CAP, from the journal's text. */
export function parseRows(text: string, sessionId: string): Row[] {
  const tail = text.length > TAIL_CHARS ? text.slice(-TAIL_CHARS) : text
  const rows: Row[] = []
  for (const line of tail.split('\n')) {
    const row = parseLine(line, sessionId)
    if (row) rows.push(row)
  }
  return rows.slice(-CAP)
}

export const rowKey = (r: Row): string => `${r.hook}|${r.ts}|${r.head.slice(0, 24)}`

/** Rows of `next` that `prev` did not hold, by key. */
export const newRows = (prev: readonly Row[], next: readonly Row[]): Row[] => {
  const seen = new Set(prev.map(rowKey))
  return next.filter(r => !seen.has(rowKey(r)))
}

// ---------------------------------------------------------------- formatting

const words = (reason: string): string =>
  reason.replace(/^skip:/, 'skip ').replace(/[_:]/g, ' ')

export const fmtDifficulty = (d: number): string => d.toFixed(1)

/** One char for a difficulty of 0-4. */
export function bar(d: number): string {
  const i = Math.round((Math.max(0, Math.min(4, d)) / 4) * (SPARK.length - 1))
  return SPARK.charAt(i)
}

export const promptRows = (rows: readonly Row[]): Row[] => rows.filter(r => r.hook === 'prompt')

/** Difficulty of the last 12 judged prompts, one bar each. */
export function sparkline(rows: readonly Row[]): string {
  return promptRows(rows)
    .filter(r => r.difficulty !== null)
    .slice(-SPARK_LENGTH)
    .map(r => bar(r.difficulty ?? 0))
    .join('')
}

export type Tally = Record<Tier, number>

/** Prompts per tier. */
export function tally(rows: readonly Row[]): Tally {
  const t: Tally = { light: 0, standard: 0, deep: 0 }
  for (const r of promptRows(rows)) if (r.tier) t[r.tier] += 1
  return t
}

export const tallyText = (t: Tally): string => `L${t.light} S${t.standard} D${t.deep}`

/** `consult(heavier)`, `none(same tier)`. */
export const actionText = (r: Row): string => `${r.action}(${words(r.reason)})`

export type Band = {
  tier: Tier | null
  /** `◆ deep` for a judged prompt, `– unclear` for one with no tier. */
  head: string
  /** The rest of the line, before the sparkline. */
  detail: string
  spark: string
  tally: string
}

/** The band's content for the latest prompt row, or null when there is none. */
export function band(rows: readonly Row[]): Band | null {
  const latest = promptRows(rows).at(-1)
  if (!latest) return null
  const spark = sparkline(rows)
  const t = tallyText(tally(rows))
  if (latest.tier === null) {
    return { tier: null, head: `– ${words(latest.reason)}`, detail: '', spark, tally: t }
  }
  const parts = [
    latest.taskKind,
    latest.difficulty === null
      ? null
      : `difficulty ${bar(latest.difficulty)} ${fmtDifficulty(latest.difficulty)}`,
    actionText(latest),
  ]
  return {
    tier: latest.tier,
    head: `${TIER_GLYPH[latest.tier]} ${latest.tier}`,
    detail: parts.filter(p => p !== null).join(' · '),
    spark,
    tally: t,
  }
}

/** The band as one plain string. */
export function bandText(rows: readonly Row[]): string {
  const b = band(rows)
  if (!b) return ''
  const front = b.detail === '' ? b.head : `${b.head} · ${b.detail}`
  return `${front}   ${b.spark}  ${b.tally}`.replace(/\s+$/, '')
}

/** The status line: the latest tier of this session, or undefined. */
export function statusText(rows: readonly Row[]): string | undefined {
  const latest = promptRows(rows).findLast(r => r.tier !== null)
  return latest?.tier ? `jev: ${latest.tier}` : undefined
}

/** The pane header's mood, from the session tally (the one playful touch). */
export function mood(rows: readonly Row[]): string {
  const tiered = promptRows(rows).filter(r => r.tier !== null)
  if (tiered.length === 0) return ''
  let streak = 0
  for (const r of [...tiered].reverse()) {
    if (r.tier !== 'deep') break
    streak += 1
  }
  if (streak >= 3) return `deep streak ×${streak}`
  if (tiered.length < 3) return 'warming up'
  const t = tally(rows)
  const total = t.light + t.standard + t.deep
  if (t.light / total >= 0.6) return 'cruising'
  if (t.deep / total >= 0.5) return 'heavy lifting'
  return 'steady climb'
}

const pad2 = (n: number): string => String(n).padStart(2, '0')
export function clockText(ts: string): string {
  const d = new Date(ts)
  return Number.isNaN(d.getTime()) ? '--:--' : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export const clip = (s: string, n: number): string =>
  n <= 0 ? '' : s.length <= n ? s : `${s.slice(0, Math.max(0, n - 1))}…`

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim()

/** `sonnet → haiku (lighter)`; a call that named no model reads `default`. */
export const routeText = (r: Row): string =>
  `${r.requestedModel ?? 'default'} → ${r.routedModel ?? '?'}`

export type PaneLine = { tier: Tier | null; time: string; glyph: string; rest: string }

/** One pane row: time, glyph, what was decided, and the head cut to `columns`. */
export function paneLine(r: Row, columns: number): PaneLine {
  const time = clockText(r.ts)
  const glyph = r.tier ? TIER_GLYPH[r.tier] : '–'
  const tier = (r.tier ?? '').padEnd(8)
  let middle: string
  if (r.hook === 'spawn') {
    const d = r.difficulty === null ? '' : ` d${fmtDifficulty(r.difficulty)}`
    const what =
      r.action === 'route'
        ? `route ${routeText(r)} (${words(r.reason.replace(/:capped$/, ''))})`
        : r.action === 'keep'
          ? `keep ${r.requestedModel ?? ''}`.trim()
          : words(r.reason)
    middle = `${tier} ↳ ${r.subagentType ?? ''}${d}  ${what}`
  } else {
    const d = r.difficulty === null ? '' : `d${fmtDifficulty(r.difficulty)}`
    middle = `${tier} ${(r.taskKind ?? '').padEnd(11)} ${d.padEnd(4)}  ${actionText(r)}`
  }
  // time, space, glyph, space precede `middle`
  const room = columns - (time.length + glyph.length + 2) - middle.length - 2
  const head = clip(oneLine(r.head), Math.max(room, 0))
  return { tier: r.tier, time, glyph, rest: `${middle}  ${head}`.replace(/\s+$/, '') }
}

export const paneLineText = (l: PaneLine): string => `${l.time} ${l.glyph} ${l.rest}`

// ---------------------------------------------------------- Agent call -> row

/**
 * Ties each Agent call to the spawn row jev-dispatch wrote for it, or to none.
 *
 * The journal holds no tool_use_id, so a row belongs to a call only when it is
 * the call's one candidate (same description head and subagent type, written
 * while the call was starting) and no other call has it as a candidate too.
 * Identical calls launched together stay unmatched: nothing is guessed.
 */
export function matchLaunches(
  launches: readonly Launch[],
  rows: readonly Row[],
): Record<string, Row> {
  const spawns = rows.filter(r => r.hook === 'spawn')
  const candidates = (l: Launch): Row[] =>
    spawns.filter(r => {
      const at = Date.parse(r.ts)
      return (
        r.subagentType === l.subagentType &&
        l.description.startsWith(r.head) &&
        at >= l.startedAt - 1000 &&
        at <= (l.endedAt ?? Infinity) + 1000
      )
    })
  const byLaunch = new Map(launches.map(l => [l.id, candidates(l)] as const))
  const claims = new Map<string, number>()
  for (const list of byLaunch.values())
    for (const r of list) claims.set(rowKey(r), (claims.get(rowKey(r)) ?? 0) + 1)

  const matched: Record<string, Row> = {}
  for (const [id, list] of byLaunch) {
    const only = list.length === 1 ? list[0] : undefined
    if (only && claims.get(rowKey(only)) === 1) matched[id] = only
  }
  return matched
}

/** The dim line under an Agent row: `↳ jev: routed sonnet → haiku (lighter, difficulty 0.4)`. */
export function launchLine(r: Row): string {
  const d = r.difficulty === null ? '' : `, difficulty ${fmtDifficulty(r.difficulty)}`
  if (r.action === 'route')
    return `↳ jev: routed ${routeText(r)} (${words(r.reason.replace(/:capped$/, ''))}${d})`
  if (r.action === 'keep') return `↳ jev: kept${r.requestedModel ? ` ${r.requestedModel}` : ''} (${words(r.reason)}${d})`
  return r.reason === 'not_targeted'
    ? '↳ jev: not targeted'
    : `↳ jev: left alone (${words(r.reason)})`
}

// ------------------------------------------------------------------- toasts

/** The toast for a new row, or undefined when it deserves none. */
export function toastFor(r: Row): string | undefined {
  if (r.hook === 'spawn')
    return r.action === 'route'
      ? `jev-dispatch routed a subagent ${routeText(r)} (${words(r.reason.replace(/:capped$/, ''))})`
      : undefined
  const d = r.difficulty === null ? '' : `, difficulty ${fmtDifficulty(r.difficulty)}`
  if (r.action === 'delegate')
    return `jev-dispatch: this prompt could go to a lighter subagent (${r.tier ?? '?'}${d})`
  if (r.action === 'consult')
    return `jev-dispatch: a stronger model is worth consulting (${r.tier ?? '?'}${d})`
  return undefined
}

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import {
  TIER_COLOR,
  band,
  launchLine,
  matchLaunches,
  mood,
  newRows,
  paneLine,
  parseRows,
  promptRows,
  statusText,
  tally,
  tallyText,
  toastFor,
} from './journal'

const PANE = 'dispatch-meter'
const SLASH = 'dispatch'
const LAUNCH_CAP = 100

// State outlives a reload: bump a tag when the type behind it changes, and the
// old value reads as the initial one.
const rows = atom({ plugin: 'dispatch-meter', key: 'rows' } as const, [], {
  shape: 'rows-1',
})
const launches = atom({ plugin: 'dispatch-meter', key: 'launches' } as const, [], {
  shape: 'launches-1',
})
const isPrimed = atom({ plugin: 'dispatch-meter', key: 'isPrimed' } as const, false)

type Engine = EngineInterface

// ------------------------------------------------------------------ journal

// jev-dispatch keeps its journal in its plugin data directory, whose name
// carries the marketplace it was installed from. Newest file wins.
async function journalPath($: Engine): Promise<string | null> {
  const home = await $.env.get('HOME')
  if (!home) return null
  const base = `${home}/.claude/plugins/data`
  const names = await $.fs
    .list(base)
    .then(list =>
      list
        .filter(e => e.kind === 'dir' && (e.name === 'jev-dispatch' || e.name.startsWith('jev-dispatch-')))
        .map(e => `${base}/${e.name}/journal.jsonl`),
    )
    .catch(() => [] as string[])
  let best: { path: string; mtimeMs: number } | null = null
  for (const path of [...names, `${home}/.claude/jev-dispatch/journal.jsonl`]) {
    const stat = await $.fs.stat(path).catch(() => undefined)
    if (stat && stat.kind === 'file' && (best === null || stat.mtimeMs > best.mtimeMs)) {
      best = { path, mtimeMs: stat.mtimeMs }
    }
  }
  return best?.path ?? null
}

/**
 * Re-reads the journal into state. Raises a toast for rows that are new since
 * the last refresh, never for what was already there when the mod started
 * (`isPrimed`). Never throws: no journal, an unreadable one or a missing
 * jev-dispatch simply leaves the meter empty.
 */
async function refresh($: Engine): Promise<void> {
  try {
    const sessionId = await $.session.id()
    const path = await journalPath($)
    let text = ''
    if (path !== null) {
      const got = await $.fs.read(path).catch(() => undefined)
      if (got === undefined) return // unreadable (too big, locked): keep what we have
      text = got
    }
    const next = parseRows(text, sessionId)
    const prev = await read($, rows)
    const primed = await read($, isPrimed)

    if (next.length !== prev.length || next.at(-1)?.ts !== prev.at(-1)?.ts) {
      await update($, rows, () => next)
    }
    if (primed) {
      const text = newRows(prev, next).map(toastFor).findLast(t => t !== undefined)
      if (text) $.ui.toast(text)
    } else {
      await update($, isPrimed, () => true)
    }
    $.ui.status(statusText(next))
  } catch {
    // A meter must never get in the way of the session.
  }
}

// ----------------------------------------------------------------- register

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: SLASH,
      description: 'Show how jev-dispatch judged this session, in a pane',
    })
    await refresh($) // primes: what is already in the journal raises no toast
    return next(e)
  })

  // 1. Events. None of these changes what they pass on.
  on('prompt.submit', async ($, e, next) => {
    const ran = await next(e)
    // jev-dispatch writes its row from its own hook: it may not be there yet.
    // turn.complete is the refresh that always sees it.
    await refresh($)
    return ran
  })

  on('turn.complete', async ($, e, next) => {
    const ran = await next(e)
    await refresh($)
    return ran
  })

  on('tool.call', { tool: 'Agent' }, async ($, e, next) => {
    // Note the call before it runs: jev-dispatch writes its spawn row while
    // the call starts, and the window [start, end] is what ties the two.
    const id = e.tool_use_id
    const startedAt = await $.clock.now()
    const description = typeof e.description === 'string' ? e.description : ''
    const subagentType = typeof e.subagent_type === 'string' ? e.subagent_type : 'general-purpose'
    await update($, launches, list =>
      [...list, { id, description, subagentType, startedAt, endedAt: null }].slice(-LAUNCH_CAP),
    ).catch(() => undefined)

    const ran = await next(e)

    try {
      const endedAt = await $.clock.now()
      await update($, launches, list => list.map(l => (l.id === id ? { ...l, endedAt } : l)))
      await refresh($)
    } catch {
      // see refresh
    }
    return ran
  })

  // 3. The pane, opened by /dispatch.
  on('command.run', { command: SLASH }, async $ => {
    await refresh($)
    await $.ui.open({ id: PANE, title: 'Dispatch meter' })
    return { text: 'Dispatch meter opened.' }
  })

  // 2. The band: one line for the latest prompt decision of this session.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const b = band(await read($, rows))
    if (e.props.hasSurvey || b === null) return next(e)

    const { Text } = $.ui.resolve(e)
    return (
      <Text wrap="truncate-end">
        {b.tier === null ? (
          <Text dimColor>{b.head}</Text>
        ) : (
          <Text color={TIER_COLOR[b.tier]}>{b.head}</Text>
        )}
        <Text dimColor>
          {b.detail === '' ? '' : ` · ${b.detail}`}
          {'   '}
          {b.spark}
          {'  '}
          {b.tally}
        </Text>
      </Text>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    const list = await read($, rows)
    const columns = e.props.bodyColumns
    const room = Math.max(1, (e.viewport?.rows ?? 24) - 7)

    if (list.length === 0) {
      return (
        <Box flexDirection="column">
          <Text dimColor>No jev-dispatch decisions for this session yet.</Text>
          <Button key="close" label="Close" onPress={() => $.ui.close({ id: PANE })} />
        </Box>
      )
    }

    const prompts = promptRows(list)
    const spawns = list.length - prompts.length
    const promptMode = prompts.at(-1)?.mode
    const spawnMode = list.findLast(r => r.hook === 'spawn')?.mode
    const modes = [
      promptMode ? `mode ${promptMode}` : null,
      spawnMode ? `spawns ${spawnMode}` : null,
    ].filter(m => m !== null)

    return (
      <Box flexDirection="column">
        <Text bold>
          jev-dispatch · {modes.join(' · ')}
        </Text>
        <Text>
          {tallyText(tally(list))}
          <Text dimColor>
            {' '}
            · {prompts.length} prompts, {spawns} subagents · mood: {mood(list)}
          </Text>
        </Text>
        <Text> </Text>
        {[...list]
          .reverse()
          .slice(0, room)
          .map(r => {
            const line = paneLine(r, columns)
            return (
              <Text wrap="truncate-end">
                <Text dimColor>{line.time} </Text>
                {line.tier === null ? (
                  <Text dimColor>{line.glyph}</Text>
                ) : (
                  <Text color={TIER_COLOR[line.tier]}>{line.glyph}</Text>
                )}
                <Text> {line.rest}</Text>
              </Text>
            )
          })}
        <Button key="close" label="Close" onPress={() => $.ui.close({ id: PANE })} />
      </Box>
    )
  })

  // 6. Under an Agent row: what jev-dispatch decided for that very launch.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (e.props.tool !== 'Agent') return next(e)
    const row = matchLaunches(await read($, launches), await read($, rows))[e.props.tool_use_id]
    if (!row) return next(e) // no trustworthy match: show nothing

    const { Box, Text } = $.ui.resolve(e)
    const engine = await next(e)
    return (
      <Box flexDirection="column">
        {engine}
        <Text dimColor>{launchLine(row)}</Text>
      </Box>
    )
  })
}


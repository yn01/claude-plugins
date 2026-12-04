import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'

import {
  band,
  bandText,
  launchLine,
  matchLaunches,
  mood,
  paneLineText,
  paneLine,
  parseRows,
  sparkline,
  statusText,
  toastFor,
} from './journal'

const SID = 'sess-1'
const OTHER = 'sess-2'

// -- journal lines as jev-dispatch writes them (only the fields the meter reads)

const prompt = (o: Record<string, unknown> = {}) =>
  JSON.stringify({
    ts: '2026-11-13T09:00:00.000Z',
    hook: 'prompt',
    session_id: SID,
    mode: 'advise',
    promptHead: 'Please implement the meter',
    signals: { taskKind: 'implement', difficulty: 2.9 },
    tier: 'deep',
    action: 'consult',
    reason: 'heavier',
    ...o,
  })

const spawn = (o: Record<string, unknown> = {}) =>
  JSON.stringify({
    ts: '2026-11-13T09:01:00.000Z',
    hook: 'spawn',
    session_id: SID,
    mode: 'apply',
    subagentType: 'general-purpose',
    requestedModel: 'sonnet',
    routedModel: 'haiku',
    direction: 'down',
    descriptionHead: 'Fix typo in README',
    signals: { taskKind: 'docs', difficulty: 0.4 },
    tier: 'light',
    action: 'route',
    reason: 'lighter',
    ...o,
  })

const journal = (...lines: string[]) => lines.join('\n') + '\n'

// -- the engine's side of a session: where the journal is and what it holds

const entry = { name: 'jev-dispatch-market', kind: 'dir', size: 0, mtimeMs: 0, isLink: false } as const

function world(
  on: On,
  file: { text: string | null },
  seen: { toasts: string[]; status: (string | undefined)[] } = { toasts: [], status: [] },
) {
  on('session.id', () => ({ value: SID }))
  on('env.get', () => ({ value: '/home/u' }))
  on('fs.list', () => ({ value: [entry] }))
  on('fs.stat', () => {
    if (file.text === null) throw new Error('ENOENT')
    return { value: { kind: 'file', size: 1, mtimeMs: 1, isLink: false } }
  })
  on('fs.read', () => {
    if (file.text === null) throw new Error('ENOENT')
    return { value: file.text }
  })
  on('command.register', () => ({ value: { command: 'dispatch' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('ui.toast', (_, e) => {
    seen.toasts.push(e.text)
    return { value: undefined }
  })
  on('ui.status', (_, e) => {
    seen.status.push(e.text)
    return { value: undefined }
  })
  return seen
}

const start = ($: { session: { start: (a: never) => Promise<unknown> } }) =>
  $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true } as never)

const BAND = {
  plugin: 'dispatch-meter',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 6,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 6 },
    view: {},
  },
} as const

const PANE = {
  plugin: 'dispatch-meter',
  component: 'Pane',
  requestId: 'dispatch-meter',
  props: {
    title: 'Dispatch meter',
    isFocused: false,
    bodyColumns: 100,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

// ------------------------------------------------------------------- parsing

describe('journal parsing', () => {
  test('keeps this session, tolerates bad lines, reads old rows as prompts', () => {
    const old = JSON.parse(prompt({ promptHead: 'old row' }))
    delete old.hook // written before jev-dispatch 0.2.0
    const text = journal(
      'not json at all',
      `{"session_id":"${SID}", broken`,
      JSON.stringify(old),
      prompt({ session_id: OTHER, promptHead: 'someone else' }),
      JSON.stringify({ session_id: SID }), // no ts
      prompt({ reason: 'skip:system_message', tier: null }), // a hand-back, not a prompt
      spawn(),
      '',
    )

    const rows = parseRows(text, SID)

    expect(rows.map(r => [r.hook, r.head])).toEqual([
      ['prompt', 'old row'],
      ['spawn', 'Fix typo in README'],
    ])
    expect(rows[1]).toMatchObject({ requestedModel: 'sonnet', routedModel: 'haiku', direction: 'down' })
  })

  test('missing fields fall back instead of throwing', () => {
    const [row] = parseRows(
      JSON.stringify({ session_id: SID, ts: '2026-11-13T09:00:00Z', tier: 'bogus' }),
      SID,
    )

    expect(row).toMatchObject({ hook: 'prompt', tier: null, difficulty: null, action: 'none', head: '' })
  })

  test('keeps the newest 200', () => {
    const lines = Array.from({ length: 230 }, (_, i) => prompt({ promptHead: `p${i}` }))

    const rows = parseRows(journal(...lines), SID)

    expect(rows.length).toBe(200)
    expect(rows[0]?.head).toBe('p30')
  })
})

// ---------------------------------------------------------------- formatting

describe('band text', () => {
  test('a deep prompt', () => {
    const rows = parseRows(journal(prompt()), SID)

    expect(bandText(rows)).toBe(
      '◆ deep · implement · difficulty ▆ 2.9 · consult(heavier)   ▆  L0 S0 D1',
    )
  })

  test('an unclear prompt reads dim and compact', () => {
    const rows = parseRows(
      journal(prompt({ tier: null, action: 'none', reason: 'unclear', signals: { taskKind: 'docs', difficulty: 1.49 } })),
      SID,
    )

    expect(band(rows)?.tier).toBeNull()
    expect(bandText(rows)).toBe('– unclear   ▄  L0 S0 D0')
  })

  test('sparkline covers the last 12 judged prompts and the tally every one', () => {
    const lines = Array.from({ length: 14 }, (_, i) =>
      prompt({ ts: `2026-11-13T09:${String(i).padStart(2, '0')}:00Z`, tier: i < 4 ? 'light' : 'standard', signals: { taskKind: 'implement', difficulty: 4 } }),
    )
    const rows = parseRows(journal(...lines), SID)

    expect(sparkline(rows)).toBe('█'.repeat(12))
    expect(bandText(rows)).toContain('L4 S10 D0')
    expect(statusText(rows)).toBe('jev: standard')
  })

  test('no rows, no band, no status', () => {
    expect(bandText([])).toBe('')
    expect(statusText([])).toBeUndefined()
  })
})

describe('mood', () => {
  const rowsOf = (tiers: string[]) =>
    parseRows(journal(...tiers.map((tier, i) => prompt({ tier, ts: `2026-11-13T09:0${i}:00Z` }))), SID)

  test('follows the tally', () => {
    expect(mood(rowsOf([]))).toBe('')
    expect(mood(rowsOf(['light']))).toBe('warming up')
    expect(mood(rowsOf(['light', 'light', 'standard']))).toBe('cruising')
    expect(mood(rowsOf(['standard', 'light', 'standard']))).toBe('steady climb')
    expect(mood(rowsOf(['deep', 'deep', 'standard', 'light']))).toBe('heavy lifting')
    expect(mood(rowsOf(['light', 'deep', 'deep', 'deep']))).toBe('deep streak ×3')
  })
})

describe('toasts and launches', () => {
  test('only a route, a delegate or a consult is worth a toast', () => {
    const [route, keep, delegate, none] = parseRows(
      journal(
        spawn(),
        spawn({ ts: '2026-11-13T09:02:00Z', action: 'keep', routedModel: null, reason: 'same_model' }),
        prompt({ ts: '2026-11-13T09:03:00Z', action: 'delegate', tier: 'light', reason: 'lighter' }),
        prompt({ ts: '2026-11-13T09:04:00Z', action: 'none', reason: 'same_tier' }),
      ),
      SID,
    )

    expect(toastFor(route!)).toBe('jev-dispatch routed a subagent sonnet → haiku (lighter)')
    expect(toastFor(keep!)).toBeUndefined()
    expect(toastFor(delegate!)).toContain('lighter subagent')
    expect(toastFor(none!)).toBeUndefined()
  })

  test('a call matches its row only when nothing is ambiguous', () => {
    const t = Date.parse('2026-11-13T09:01:00.000Z')
    const rows = parseRows(
      journal(
        spawn(),
        spawn({ ts: '2026-11-13T09:05:00.000Z', descriptionHead: 'Same words' }),
        spawn({ ts: '2026-11-13T09:05:00.500Z', descriptionHead: 'Same words' }),
      ),
      SID,
    )
    const call = (id: string, description: string, startedAt: number) => ({
      id,
      description,
      subagentType: 'general-purpose',
      startedAt,
      endedAt: startedAt + 2000,
    })

    const matched = matchLaunches(
      [
        call('a', 'Fix typo in README', t - 100),
        call('b', 'Same words', Date.parse('2026-11-13T09:05:00Z') - 100),
        call('c', 'Same words', Date.parse('2026-11-13T09:05:00Z') - 50),
      ],
      rows,
    )

    expect(Object.keys(matched)).toEqual(['a'])
    expect(launchLine(matched.a!)).toBe('↳ jev: routed sonnet → haiku (lighter, difficulty 0.4)')
  })

  test('pane lines show requested → routed and are cut to the width (100 cells)', () => {
    const [row] = parseRows(journal(spawn({ descriptionHead: 'x'.repeat(200) })), SID)

    const text = paneLineText(paneLine(row!, 100))

    expect(text).toContain('route sonnet → haiku (lighter)')
    expect(text.length).toBeLessThanOrEqual(100)
  })
})

// ---------------------------------------------------------------- the session

describe('in a session', () => {
  test('the band shows the latest decision, on every surface that has one', async ($, on) => {
    world(on, { text: journal(prompt()) })
    await start($)

    for (const surface of ['terminal', 'desktop'] as const) {
      const ui = await $.ui.mount({ ...BAND, surface })
      expect((await ui.find({ type: 'Text', text: /deep/ }))?.text).toContain('◆ deep')
      expect((await ui.find({ type: 'Text', text: /L0 S0 D1/ }))?.text).toContain('consult(heavier)')
      await ui.unmount()
    }
  })

  test('no journal: no band, nothing thrown, the pane says so', async ($, on) => {
    world(on, { text: null })
    on('ui.render', ($, e) => {
      const { Text } = $.ui.resolve(e)
      return <Text>engine</Text>
    })
    await start($)

    const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
    expect((await band.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
    await band.unmount()

    const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
    expect((await pane.find({ type: 'Text', text: /No jev-dispatch/ }))?.text).toBe(
      'No jev-dispatch decisions for this session yet.',
    )
    await pane.unmount()
  })

  test('the pane lists a spawn route, on every surface', async ($, on) => {
    world(on, { text: journal(prompt(), spawn()) })
    await start($)

    for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
      const ui = await $.ui.mount({ ...PANE, surface })
      expect((await ui.find({ type: 'Text', text: /route sonnet → haiku/ }))?.text).toContain(
        'Fix typo in README',
      )
      expect((await ui.find({ type: 'Text', text: /mood/ }))?.text).toContain('mood: warming up')
      await ui.unmount()
    }
  })

  test('a new routed spawn toasts; the backlog on start does not', async ($, on) => {
    const file = { text: journal(prompt(), spawn()) as string | null }
    const seen = world(on, file)

    await start($)
    expect(seen.toasts).toEqual([])
    expect(seen.status.at(-1)).toBe('jev: deep')

    file.text = journal(prompt(), spawn(), spawn({ ts: '2026-11-13T09:09:00Z', descriptionHead: 'Rename a variable', requestedModel: 'opus', routedModel: 'sonnet' }))
    await $.prompt.submit({ text: 'hello', wait: false, origin: { kind: 'composer' } })

    expect(seen.toasts).toEqual(['jev-dispatch routed a subagent opus → sonnet (lighter)'])
  })

  test('an Agent row gets its own decision line, and a stranger gets none', async ($, on) => {
    const file = { text: journal(prompt()) as string | null }
    world(on, file)
    mock.clock(on, { now: Date.parse('2026-11-13T09:01:00.000Z') })
    let id = ''
    on('tool.call', (_, e) => {
      id = e.tool_use_id
      // jev-dispatch writes its spawn row while the call starts.
      file.text = journal(prompt(), spawn())
      return { result: {} }
    })
    on('ui.render', ($, e) => {
      const { Text } = $.ui.resolve(e)
      return <Text>engine row</Text>
    })
    await start($)

    await $.tool.call({
      tool: 'Agent',
      description: 'Fix typo in README',
      prompt: 'fix it',
      subagent_type: 'general-purpose',
    })

    const row = (tool_use_id: string) =>
      ({
        plugin: 'dispatch-meter',
        component: 'ToolUse',
        requestId: tool_use_id,
        surface: 'desktop',
        props: { tool_use_id, tool: 'Agent', input: {}, isRunning: false, isErrored: false, isInterrupted: false },
      }) as const

    const mine = await $.ui.mount(row(id))
    expect((await mine.find({ type: 'Text', text: /engine row/ }))?.text).toBe('engine row')
    expect((await mine.find({ type: 'Text', text: /jev:/ }))?.text).toBe(
      '↳ jev: routed sonnet → haiku (lighter, difficulty 0.4)',
    )
    await mine.unmount()

    const other = await $.ui.mount(row('toolu_unknown'))
    expect(await other.find({ type: 'Text', text: /jev:/ })).toBeUndefined()
    await other.unmount()
  })

  test('a value stored under an older shape is declined', async ($, on) => {
    // What the code before this edit wrote stays through a reload.
    on('state.get', () => ({
      value: { value: [{ tier: 'deep', head: 'old' }], version: 1 },
    }))

    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

    expect((await ui.find({ type: 'Text' }))?.text).toBe('No jev-dispatch decisions for this session yet.')
    await ui.unmount()
  })
})

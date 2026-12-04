// The $.state contract of dispatch-meter: what the mod keeps for the session.
// Change a shape tag in hooks/register.tsx whenever a type below changes.

export type DispatchMeterTier = 'light' | 'standard' | 'deep'

/** One jev-dispatch journal row, cut down to what the meter shows. */
export type DispatchMeterRow = {
  hook: 'prompt' | 'spawn'
  ts: string
  mode: string
  tier: DispatchMeterTier | null
  taskKind: string | null
  difficulty: number | null
  action: string
  reason: string
  /** promptHead for a prompt row, descriptionHead for a spawn row. */
  head: string
  subagentType: string | null
  requestedModel: string | null
  routedModel: string | null
  direction: 'up' | 'down' | null
}

/** One Agent tool call this mod saw, kept to tie it to its spawn row. */
export type DispatchMeterLaunch = {
  id: string
  description: string
  subagentType: string
  /** When the call began (ms), and when it returned (null while it runs). */
  startedAt: number
  endedAt: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'dispatch-meter': {
      rows: Shaped<DispatchMeterRow[]>
      launches: Shaped<DispatchMeterLaunch[]>
      /** True once a refresh has run, so what was already there raises no toast. */
      isPrimed: boolean
    }
  }
}

// A simulated clock. Time only moves when the demo moves it, and every timed rule
// (reminders, hold expiry, synchronisation, retention) fires in chronological order.
import { MINUTE } from './model.ts'
import type { State } from './model.ts'
import { sendReminder } from './messages.ts'
import { attemptSync } from './sync.ts'
import { expireHold, purgeWaitlist } from './waitlist.ts'

function nextEvent(state: State): { at: number; run: () => void } | undefined {
  const events = [
    ...state.reminders.filter((r) => r.status === 'pending')
      .map((r) => ({ at: r.dispatchAt, run: () => sendReminder(state, r.id) })),
    ...state.holds.filter((h) => h.status === 'active')
      .map((h) => ({ at: h.expiresAt, run: () => expireHold(state, h.id) })),
  ]
  if (state.sync.nextAttemptAt !== undefined) {
    events.push({ at: state.sync.nextAttemptAt, run: () => attemptSync(state) })
  }
  return events.sort((a, b) => a.at - b.at)[0]
}

export function advance(state: State, to: number) {
  for (let event = nextEvent(state); event && event.at <= to; event = nextEvent(state)) {
    state.now = Math.max(state.now, event.at)
    event.run()
  }
  state.now = Math.max(state.now, to)
  purgeWaitlist(state)
}

export const nextEventAt = (state: State) => {
  const event = nextEvent(state)
  return event ? Math.max(event.at, state.now + MINUTE / 60) : undefined
}

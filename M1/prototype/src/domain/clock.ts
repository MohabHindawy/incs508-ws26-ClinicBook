// A simulated clock. Time only moves when the demo moves it, and every timed rule
// (reminders, no-shows, synchronisation, retention) fires in chronological order.
import { DAY, MINUTE, NO_SHOW_AFTER, nextSeq, RETENTION_NO_SHOW_MONTHS, RETENTION_SHORT_DAYS } from './model.ts'
import type { State } from './model.ts'
import { sendReminder, sendWarning } from './messages.ts'
import { attemptSync } from './sync.ts'

/** "Within 20 minutes" includes minute 20, so the no-show is recorded one second later. */
const noShowAt = (start: number) => start + NO_SHOW_AFTER + 1000

function recordNoShow(state: State, apptId: string) {
  const appt = state.appointments.find((a) => a.id === apptId)
  if (!appt) return
  appt.status = 'no-show'
  state.history.push({
    id: `hist-${nextSeq(state)}`, apptId, patientId: appt.patientId, kind: 'no-show', apptStart: appt.start,
  })
  sendWarning(state, appt) // R12
}

function nextEvent(state: State): { at: number; run: () => void } | undefined {
  const events = [
    ...state.reminders.filter((r) => r.status === 'pending')
      .map((r) => ({ at: r.dispatchAt, run: () => sendReminder(state, r.id) })),
    ...state.appointments.filter((a) => a.status === 'booked')
      .map((a) => ({ at: noShowAt(a.start), run: () => recordNoShow(state, a.id) })),
  ]
  if (state.sync.nextAttemptAt !== undefined) {
    events.push({ at: state.sync.nextAttemptAt, run: () => attemptSync(state) })
  }
  return events.sort((a, b) => a.at - b.at)[0]
}

function monthsAfter(time: number, months: number) {
  const d = new Date(time)
  d.setMonth(d.getMonth() + months)
  return d.getTime()
}

/** BR-05 retention. */
function purge(state: State) {
  const shortExpired = (start: number) => start + RETENTION_SHORT_DAYS * DAY < state.now
  state.history = state.history.filter((h) => h.kind === 'no-show'
    ? monthsAfter(h.apptStart, RETENTION_NO_SHOW_MONTHS) >= state.now
    : !shortExpired(h.apptStart))
  state.appointments = state.appointments.filter((a) => !(a.status === 'arrived' && shortExpired(a.start))
    && !(a.status === 'no-show' && monthsAfter(a.start, RETENTION_NO_SHOW_MONTHS) < state.now))
  state.emails = state.emails.filter((e) => !(e.kind === 'warning' && shortExpired(e.sentAt)))
}

export function advance(state: State, to: number) {
  for (let event = nextEvent(state); event && event.at <= to; event = nextEvent(state)) {
    state.now = Math.max(state.now, event.at)
    event.run()
  }
  state.now = Math.max(state.now, to)
  purge(state)
}

export const nextEventAt = (state: State) => {
  const event = nextEvent(state)
  return event ? Math.max(event.at, state.now + MINUTE / 60) : undefined
}

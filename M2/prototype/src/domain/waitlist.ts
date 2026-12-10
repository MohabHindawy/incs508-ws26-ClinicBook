// F6: the waitlist and the hold of a released slot (R16 to R21, BR-10).
import { canDo, deny } from './access.ts'
import { fail, HOLD_FOR, MAX_WAITLIST, nextSeq, OFFER_LEAD, ok, TYPE_RULES, userById } from './model.ts'
import type { Appointment, ApptType, Hold, Release, Result, State, WaitlistEntry } from './model.ts'
import { scheduleReminders, sendOffer } from './messages.ts'
import { addDays, freeSlots, isOnGrid, isTaken, isWeekday, limitFailure, startOfDay } from './slots.ts'
import { pushAppointment, pushHold, pushRelease } from './sync.ts'

export const activeHolds = (state: State) => state.holds.filter((h) => h.status === 'active')

const slotKey = (slot: { clinicianId: string; start: number }) => `${slot.clinicianId}@${slot.start}`

/** The last day of the BR-07 booking window of a type. */
export const lastBookableDay = (type: ApptType, now: number) => addDays(startOfDay(now), TYPE_RULES[type].windowDays)

export interface JoinInput {
  patientId: string
  type: ApptType
  from: number
  to: number
}

function rangeProblem(state: State, { type, from, to }: JoinInput) {
  if (from < startOfDay(state.now) || to < from || to > lastBookableDay(type, state.now)) return true
  for (let day = from; day <= to; day = addDays(day, 1)) if (isWeekday(day)) return false
  return true // the Health Center is closed on every day of the range
}

/** R16 */
export function joinWaitlist(state: State, actorId: string, input: JoinInput): Result<WaitlistEntry> {
  const { patientId, type, from, to } = input
  const patient = userById(patientId)
  if (!canDo(userById(actorId), 'waitlist', { patientId }) || patient.role !== 'patient') return deny(state, actorId, 'join the waitlist')
  if (!patient.active) return fail('ACCOUNT_INACTIVE', 'This university account is not active.', 'Dieses Universitätskonto ist nicht aktiv.')
  if (rangeProblem(state, input)) {
    const days = TYPE_RULES[type].windowDays
    return fail('BAD_RANGE', `Choose a date range with at least one opening day, from today to ${days} days ahead (BR-07).`,
      `Bitte wählen Sie einen Zeitraum mit mindestens einem Öffnungstag, von heute bis ${days} Tage im Voraus (BR-07).`)
  }

  // Every unmet condition is named, as R16 requires.
  const problems: { code: string; en: string; de: string }[] = []
  if (freeSlots(state, type, from, to).length) {
    problems.push({ code: 'SLOT_FREE', en: 'There is still a free slot of this type in that date range. Book it instead.',
      de: 'In diesem Zeitraum ist noch ein Termin dieser Art frei. Bitte buchen Sie ihn.' })
  }
  if (state.waitlist.filter((w) => w.patientId === patientId).length >= MAX_WAITLIST) {
    problems.push({ code: 'WAITLIST_FULL', en: `BR-10 limit: there are already ${MAX_WAITLIST} active waitlist entries.`,
      de: `BR-10 Begrenzung: Es gibt bereits ${MAX_WAITLIST} aktive Wartelisteneinträge.` })
  }
  if (problems.length) return fail(problems[0].code, problems.map((p) => p.en).join(' '), problems.map((p) => p.de).join(' '))

  const entry: WaitlistEntry = { id: `wait-${nextSeq(state)}`, patientId, type, from, to, joinedAt: state.now, declined: [] }
  state.waitlist.push(entry)
  return ok({ ...entry })
}

/** R17 */
export function leaveWaitlist(state: State, actorId: string, entryId: string): Result<WaitlistEntry> {
  const entry = state.waitlist.find((w) => w.id === entryId)
  if (!entry || !canDo(userById(actorId), 'waitlist', { patientId: entry.patientId })) return deny(state, actorId, 'leave the waitlist')
  state.waitlist = state.waitlist.filter((w) => w !== entry)
  // A slot held for the deleted entry will not be accepted, so it is processed like an expired hold.
  const hold = activeHolds(state).find((h) => h.entryId === entry.id)
  if (hold) endHold(state, hold, 'withdrawn')
  return ok({ ...entry })
}

type Slot = { clinicianId: string; type: ApptType; start: number; durationMin: number }

/** R18: hold a released slot for the eligible entry that has waited longest, or leave it free. */
export function releaseSlot(state: State, { clinicianId, type, start, durationMin }: Slot) {
  // Already past, off the grid or still occupied: there is no slot to release.
  if (start <= state.now || !isOnGrid(type, start) || isTaken(state, clinicianId, start, durationMin)) return
  const release: Release = { at: state.now, clinicianId, type, start, outcome: 'too-late', skipped: [] }
  state.releases.push(release)
  if (start - state.now < OFFER_LEAD) return

  release.outcome = 'nobody'
  const day = startOfDay(start)
  const matching = state.waitlist.filter((w) => w.type === type && w.from <= day && day <= w.to)
    .sort((a, b) => a.joinedAt - b.joinedAt)
  for (const entry of matching) {
    const reason = entry.declined.includes(slotKey({ clinicianId, start })) ? 'declined' as const
      : activeHolds(state).some((h) => h.entryId === entry.id) ? 'has-offer' as const
        : !userById(entry.patientId).active || limitFailure(state, entry.patientId, type) ? 'limit' as const
          : undefined
    if (reason) {
      release.skipped.push({ patientId: entry.patientId, reason })
      continue
    }
    const seq = nextSeq(state)
    const hold: Hold = {
      id: `appt-${seq}`, bookingNo: `CB-${seq}`, entryId: entry.id, patientId: entry.patientId, type, clinicianId,
      start, durationMin, placedAt: state.now, expiresAt: state.now + HOLD_FOR, token: crypto.randomUUID(), status: 'active',
    }
    state.holds.push(hold)
    Object.assign(release, { outcome: 'held', patientId: entry.patientId })
    pushHold(state, hold)
    sendOffer(state, hold) // R19
    return
  }
}

/** R21 */
function endHold(state: State, hold: Hold, status: 'expired' | 'withdrawn') {
  hold.status = status
  state.waitlist.find((w) => w.id === hold.entryId)?.declined.push(slotKey(hold))
  pushRelease(state, hold)
  releaseSlot(state, hold)
}

export function expireHold(state: State, holdId: string) {
  const hold = activeHolds(state).find((h) => h.id === holdId)
  if (hold) endHold(state, hold, 'expired')
}

const linkInvalid = () => fail('LINK_INVALID', 'This link is no longer valid.', 'Dieser Link ist nicht mehr gültig.')

/** R20. The caller has signed in at the University (R03): `userId` is that person. */
export function acceptOffer(state: State, userId: string, token: string): Result<Appointment> {
  const hold = state.holds.find((h) => h.token === token)
  if (!hold || hold.status === 'accepted' || hold.status === 'withdrawn') return linkInvalid()
  if (hold.patientId !== userId) {
    return fail('NOT_YOUR_OFFER', 'This offer was made to a different university account.',
      'Dieses Angebot gilt für ein anderes Universitätskonto.')
  }
  if (hold.status === 'expired' || state.now >= hold.expiresAt) {
    return fail('OFFER_EXPIRED', 'The offer has expired. The slot is no longer held for you.',
      'Das Angebot ist abgelaufen. Der Termin ist nicht mehr für Sie reserviert.')
  }
  const limit = limitFailure(state, userId, hold.type)
  if (limit) return limit

  const { id, bookingNo, patientId, type, clinicianId, start, durationMin } = hold
  const appt: Appointment = { id, bookingNo, patientId, type, clinicianId, start, durationMin, status: 'booked' }
  hold.status = 'accepted'
  state.appointments.push(appt)
  state.waitlist = state.waitlist.filter((w) => w.id !== hold.entryId)
  scheduleReminders(state, appt)
  pushAppointment(state, appt)
  return ok({ ...appt })
}

/** BR-10: an entry ends with its date range. */
export function purgeWaitlist(state: State) {
  state.waitlist = state.waitlist.filter((w) => addDays(w.to, 1) > state.now)
}

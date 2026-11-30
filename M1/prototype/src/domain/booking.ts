// F1 (book, reschedule, cancel, sign in) and the F4 actions tied to them.
// Every function checks BR-02 first, so no screen can bypass the rules (SRS 5.3).
import { canDo, deny } from './access.ts'
import { fail, LATE_WITHIN, MAX_FUTURE, MAX_FUTURE_COUNSELLING, nextSeq, ok, TYPE_RULES, userById } from './model.ts'
import type { Appointment, ApptType, Result, State, User } from './model.ts'
import { scheduleReminders, withdrawReminders } from './messages.ts'
import { addDays, inWindow, isOnGrid, isTaken, providersFor, startOfDay } from './slots.ts'
import { pushAppointment } from './sync.ts'

/** R03: stands in for the University SSO. There is deliberately no password anywhere. */
export function signIn(userId: string): Result<User> {
  const user = userById(userId)
  if (!user.active) {
    return fail('ACCOUNT_INACTIVE', 'Access refused: this university account is not active.',
      'Zugriff verweigert: Dieses Universitätskonto ist nicht aktiv.')
  }
  return ok(user)
}

const slotTaken = () => fail('SLOT_TAKEN', 'This slot is no longer free. Choose another one.',
  'Dieser Termin ist nicht mehr frei. Bitte wählen Sie einen anderen.')

function checkTime(state: State, type: ApptType, start: number): Result<undefined> {
  if (!isOnGrid(type, start)) {
    return fail('OUTSIDE_HOURS', 'BR-07 opening hours: choose a slot on Monday to Friday between 08:00 and 16:00.',
      'BR-07 Öffnungszeiten: Bitte wählen Sie einen Termin von Montag bis Freitag zwischen 08:00 und 16:00 Uhr.')
  }
  if (!inWindow(type, start, state.now)) {
    const days = TYPE_RULES[type].windowDays
    return fail('OUTSIDE_WINDOW', `BR-07 booking window: this type can be booked from 1 hour to ${days} days ahead.`,
      `BR-07 Buchungszeitraum: Diese Terminart ist ab 1 Stunde bis ${days} Tage im Voraus buchbar.`)
  }
  return ok(undefined)
}

export interface BookInput {
  patientId: string
  type: ApptType
  start: number
  clinicianId?: string
}

export function book(state: State, actorId: string, input: BookInput): Result<Appointment> {
  const { patientId, type, start } = input
  const patient = userById(patientId)
  if (!canDo(userById(actorId), 'book', { patientId }) || patient.role !== 'patient') return deny(state, actorId, 'book')
  const signedIn = signIn(patientId)
  if (!signedIn.ok) return signedIn

  const time = checkTime(state, type, start)
  if (!time.ok) return time

  const future = state.appointments.filter((a) => a.patientId === patientId && a.status !== 'cancelled' && a.start > state.now)
  if (type === 'counselling' && future.filter((a) => a.type === 'counselling').length >= MAX_FUTURE_COUNSELLING) {
    return fail('LIMIT_COUNSELLING', `BR-07 limit: only ${MAX_FUTURE_COUNSELLING} future counselling appointment is allowed.`,
      `BR-07 Begrenzung: Nur ${MAX_FUTURE_COUNSELLING} zukünftiger Beratungstermin ist erlaubt.`)
  }
  if (future.length >= MAX_FUTURE) {
    return fail('LIMIT_FUTURE', `BR-07 limit: at most ${MAX_FUTURE} future appointments at a time.`,
      `BR-07 Begrenzung: Höchstens ${MAX_FUTURE} zukünftige Termine gleichzeitig.`)
  }

  const durationMin = TYPE_RULES[type].durationMin
  const clinician = providersFor(type)
    .filter((p) => !input.clinicianId || p.id === input.clinicianId)
    .find((p) => !isTaken(state, p.id, start, durationMin))
  if (!clinician) return slotTaken()

  const seq = nextSeq(state)
  const appt: Appointment = {
    id: `appt-${seq}`, bookingNo: `CB-${seq}`, patientId, type, clinicianId: clinician.id,
    start, durationMin, status: 'booked',
  }
  state.appointments.push(appt)
  scheduleReminders(state, appt)
  pushAppointment(state, appt)
  return ok({ ...appt })
}

/** Common R02 checks: the record exists, BR-02 allows it, it is active and has not started. */
function changeable(state: State, actorId: string, apptId: string, action: 'reschedule' | 'cancel'): Result<Appointment> {
  const appt = state.appointments.find((a) => a.id === apptId)
  if (!appt || !canDo(userById(actorId), action, appt)) return deny(state, actorId, action)
  if (appt.status !== 'booked') {
    return fail('NOT_ACTIVE', 'This appointment is no longer active.', 'Dieser Termin ist nicht mehr aktiv.')
  }
  if (state.now >= appt.start) {
    return fail('ALREADY_STARTED', 'The appointment has already started, so it cannot be changed.',
      'Der Termin hat bereits begonnen und kann nicht mehr geändert werden.')
  }
  return ok(appt)
}

export const isLateNow = (state: State, actorId: string, appt: { start: number }) =>
  userById(actorId).role === 'patient' && appt.start - state.now <= LATE_WITHIN

/** R10: only a patient's own change inside the BR-04 time frame is recorded. */
function recordIfLate(state: State, actorId: string, appt: Appointment) {
  if (!isLateNow(state, actorId, appt)) return
  state.history.push({
    id: `hist-${nextSeq(state)}`, apptId: appt.id, patientId: appt.patientId,
    kind: 'late-cancellation', apptStart: appt.start,
  })
}

export function cancel(state: State, actorId: string, apptId: string): Result<Appointment> {
  const found = changeable(state, actorId, apptId, 'cancel')
  if (!found.ok) return found
  const appt = found.value
  recordIfLate(state, actorId, appt)
  appt.status = 'cancelled'
  withdrawReminders(state, appt.id)
  pushAppointment(state, appt)
  return ok({ ...appt })
}

export function reschedule(
  state: State, actorId: string, apptId: string, newStart: number, clinicianId?: string,
): Result<Appointment> {
  const found = changeable(state, actorId, apptId, 'reschedule')
  if (!found.ok) return found
  const appt = found.value
  const time = checkTime(state, appt.type, newStart)
  if (!time.ok) return time

  const actor = userById(actorId)
  // A clinician acts on "own" appointments only, so the new slot stays with that clinician.
  const wanted = actor.role === 'physician' || actor.role === 'psychologist' ? actor.id : clinicianId
  const free = providersFor(appt.type)
    .filter((p) => !wanted || p.id === wanted)
    .filter((p) => !isTaken(state, p.id, newStart, appt.durationMin, appt.id))
  const clinician = free.find((p) => p.id === appt.clinicianId) ?? free[0]
  if (!clinician || (newStart === appt.start && clinician.id === appt.clinicianId)) return slotTaken()

  // All checks passed. Only now is the original touched (SRS 5.2, failed changes).
  recordIfLate(state, actorId, appt)
  appt.start = newStart
  appt.clinicianId = clinician.id
  appt.confirmedAt = undefined
  withdrawReminders(state, appt.id)
  scheduleReminders(state, appt)
  pushAppointment(state, appt)
  return ok({ ...appt })
}

/** BR-02 arrival marking, including the R11 correction of a recorded no-show. */
export function markArrival(state: State, actorId: string, apptId: string): Result<Appointment> {
  const appt = state.appointments.find((a) => a.id === apptId)
  if (!appt || !canDo(userById(actorId), 'arrive', appt)) return deny(state, actorId, 'mark arrival')

  if (appt.status === 'no-show') {
    if (state.now >= addDays(appt.start, 1)) { // BR-06: until 23:59 on the appointment day
      return fail('CORRECTION_EXPIRED', 'The correction time frame has expired (BR-06). The no-show stays recorded.',
        'Die Korrekturfrist ist abgelaufen (BR-06). Der versäumte Termin bleibt vermerkt.')
    }
    state.history = state.history.filter((h) => !(h.apptId === appt.id && h.kind === 'no-show'))
  } else if (appt.status !== 'booked') {
    return fail('NOT_ACTIVE', 'This appointment is not waiting for an arrival.', 'Für diesen Termin wird keine Ankunft erwartet.')
  } else if (startOfDay(appt.start) > state.now) {
    return fail('NOT_TODAY', 'Arrival can only be marked on the day of the appointment.',
      'Die Ankunft kann nur am Termintag vermerkt werden.')
  }
  appt.status = 'arrived'
  return ok({ ...appt })
}

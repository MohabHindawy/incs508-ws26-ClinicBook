// F5: a simulated MediDesk and the two-way exchange defined by BR-09.
import { fail, nextSeq, ok, RETRIES_BEFORE_ERROR, RETRY_EVERY, SYNC_DELAY, userById } from './model.ts'
import type { Appointment, Change, Hold, MdEntry, Result, State, WireData } from './model.ts'
import { scheduleReminders, withdrawReminders } from './messages.ts'
import { overlaps } from './slots.ts'

const pad = (n: number) => String(n).padStart(2, '0')

function when(time: number) {
  const d = new Date(time)
  return { date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }
}

/** Builds the payload field by field, so only BR-09 data items can ever cross. */
function wireData(entry: MdEntry): WireData {
  const data: WireData = {
    ...when(entry.start), durationMin: entry.durationMin,
    clinician: userById(entry.clinicianId).name, status: entry.status,
  }
  if (entry.kind === 'appointment') {
    Object.assign(data, {
      appointmentType: entry.type, bookingNo: entry.bookingNo,
    })
    // TBD-05. A hold carries no identity: it would reveal a waitlist entry, which never crosses (BR-09).
    if (entry.patientName) Object.assign(data, { patientName: entry.patientName, universityId: entry.universityId })
  }
  return data
}

function scheduleAttempt(state: State) {
  state.sync.nextAttemptAt ??= state.now + SYNC_DELAY
}

function enqueue(state: State, direction: Change['direction'], op: Change['op'], entry: MdEntry, data = wireData(entry)) {
  state.sync.pending.push({
    seq: nextSeq(state), direction, createdAt: state.now, op, refId: entry.id,
    clinicianId: entry.clinicianId, start: entry.start, durationMin: entry.durationMin, data,
  })
  scheduleAttempt(state)
}

const toEntry = (a: Appointment): MdEntry => {
  const patient = userById(a.patientId)
  return {
    id: a.id, kind: 'appointment', clinicianId: a.clinicianId, start: a.start, durationMin: a.durationMin, type: a.type,
    status: a.status === 'cancelled' ? 'cancelled' : a.confirmedAt === undefined ? 'booked' : 'confirmed',
    bookingNo: a.bookingNo, patientName: patient.name, universityId: patient.universityId,
  }
}

export function pushAppointment(state: State, appt: Appointment, op: 'upsert' | 'confirm' = 'upsert') {
  enqueue(state, 'to-medidesk', op, toEntry(appt))
}

const holdEntry = (h: Hold): MdEntry => ({
  id: h.id, kind: 'appointment', clinicianId: h.clinicianId, start: h.start, durationMin: h.durationMin, type: h.type,
  status: 'held', bookingNo: h.bookingNo,
})

/** R18: MediDesk sees a held slot as unavailable. */
export function pushHold(state: State, hold: Hold) {
  enqueue(state, 'to-medidesk', 'upsert', holdEntry(hold))
}

/** R21: the hold ended without a booking, so MediDesk frees the time again. */
export function pushRelease(state: State, hold: Hold) {
  const entry = holdEntry(hold)
  enqueue(state, 'to-medidesk', 'release', entry, { ...wireData(entry), status: 'free' })
}

// ---- Actions a clinician takes inside MediDesk ----

export function mdBlock(state: State, clinicianId: string, start: number, durationMin: number) {
  const entry: MdEntry = { id: `block-${nextSeq(state)}`, kind: 'block', clinicianId, start, durationMin, status: 'blocked' }
  state.mdEntries.push(entry)
  enqueue(state, 'to-clinicbook', 'block', entry)
}

export function mdUnblock(state: State, blockId: string) {
  const entry = state.mdEntries.find((e) => e.id === blockId && e.kind === 'block')
  if (!entry) return
  state.mdEntries = state.mdEntries.filter((e) => e !== entry)
  enqueue(state, 'to-clinicbook', 'unblock', entry, { ...wireData(entry), status: 'free' })
}

export function mdCancelAppointment(state: State, apptId: string) {
  const entry = state.mdEntries.find((e) => e.id === apptId) ?? pendingEntry(state, apptId)
  if (!entry) return
  entry.status = 'cancelled'
  enqueue(state, 'to-clinicbook', 'md-cancel', entry)
}

export function mdMoveAppointment(state: State, apptId: string, newStart: number): Result<undefined> {
  const entry = state.mdEntries.find((e) => e.id === apptId && (e.status === 'booked' || e.status === 'confirmed'))
  if (!entry) return fail('NOT_ACTIVE', 'MediDesk has no active entry for this appointment.', 'Kein aktiver Eintrag in MediDesk.')
  const clash = state.mdEntries.some((e) => e.id !== apptId && e.status !== 'cancelled'
    && e.clinicianId === entry.clinicianId && overlaps(e.start, e.durationMin, newStart, entry.durationMin))
  if (clash) {
    return fail('SLOT_TAKEN', 'That time is not free in the calendar.', 'Diese Zeit ist im Kalender nicht frei.')
  }
  entry.start = newStart
  entry.status = 'booked' // a moved appointment has to be confirmed again
  enqueue(state, 'to-clinicbook', 'md-move', entry)
  return ok(undefined)
}

/** An appointment MediDesk has not received yet. */
function pendingEntry(state: State, apptId: string): MdEntry | undefined {
  const appt = state.appointments.find((a) => a.id === apptId)
  if (!appt) return undefined
  const entry = toEntry(appt)
  state.mdEntries.push(entry)
  return entry
}

// ---- Delivery ----

function raiseAlert(state: State, apptId: string, otherId: string, en: string, de: string) {
  if (state.alerts.some((a) => a.apptId === apptId && a.blockId === otherId)) return
  state.alerts.push({ id: `alert-${nextSeq(state)}`, at: state.now, apptId, blockId: otherId, dismissed: false, message: { en, de } })
}

const isClinicianChange = (c: Change) => c.op === 'md-cancel' || c.op === 'md-move'

function applyToMediDesk(state: State, change: Change) {
  if (change.op === 'release') {
    state.mdEntries = state.mdEntries.filter((e) => e.id !== change.refId)
    return
  }
  const entry: MdEntry = {
    id: change.refId, kind: 'appointment', clinicianId: change.clinicianId, start: change.start,
    durationMin: change.durationMin, type: change.data.appointmentType,
    status: change.data.status === 'free' ? 'cancelled' : change.data.status,
    bookingNo: change.data.bookingNo, patientName: change.data.patientName, universityId: change.data.universityId,
  }
  const index = state.mdEntries.findIndex((e) => e.id === entry.id)
  if (index < 0) state.mdEntries.push(entry)
  else state.mdEntries[index] = entry
}

/**
 * A clinician cancelled or moved an appointment in MediDesk. If ClinicBook changed the same
 * appointment before the two met: a cancellation from either side stands, otherwise MediDesk's time wins.
 */
function applyClinicianChange(state: State, change: Change, bothChanged: boolean) {
  const appt = state.appointments.find((a) => a.id === change.refId)
  const entry = state.mdEntries.find((e) => e.id === change.refId)
  if (!appt || !entry) return

  if (appt.status === 'cancelled') { // the cancellation stands, so MediDesk has to follow
    entry.status = 'cancelled'
    return
  }
  if (bothChanged) {
    raiseAlert(state, appt.id, `both-${change.seq}`,
      `${appt.bookingNo} was changed in both systems. The MediDesk change was applied. Please tell the patient.`,
      `${appt.bookingNo} wurde in beiden Systemen geändert. Die MediDesk-Änderung gilt. Bitte Patient informieren.`)
  }
  withdrawReminders(state, appt.id)
  if (entry.status === 'cancelled') {
    appt.status = 'cancelled'
  } else {
    appt.start = entry.start
    appt.clinicianId = entry.clinicianId
    appt.confirmedAt = undefined
    scheduleReminders(state, appt)
  }
}

function apply(state: State, change: Change, batch: Change[]) {
  const sameAppt = (other: Change) => other.refId === change.refId
  if (change.direction === 'to-medidesk') {
    // Never overwrite a MediDesk change that ClinicBook has not received yet.
    if (!batch.some((c) => sameAppt(c) && isClinicianChange(c))) applyToMediDesk(state, change)
  } else if (change.op === 'block') {
    state.blocks.push({ id: change.refId, clinicianId: change.clinicianId, start: change.start, durationMin: change.durationMin })
  } else if (change.op === 'unblock') {
    state.blocks = state.blocks.filter((b) => b.id !== change.refId)
  } else {
    applyClinicianChange(state, change, batch.some((c) => sameAppt(c) && c.direction === 'to-medidesk' && c.op !== 'confirm'))
  }
}

/** R26: tell reception about any booked or held time that clashes. Bookings and holds are kept. */
function alertConflicts(state: State) {
  const used = [
    ...state.appointments.filter((a) => a.status === 'booked').map((a) => ({ ...a, held: false })),
    ...state.holds.filter((h) => h.status === 'active').map((h) => ({ ...h, held: true })),
  ]
  used.forEach((item, index) => {
    const clashes = (other: { clinicianId: string; start: number; durationMin: number }) =>
      item.clinicianId === other.clinicianId && overlaps(item.start, item.durationMin, other.start, other.durationMin)
    for (const block of state.blocks.filter(clashes)) {
      raiseAlert(state, item.id, block.id,
        item.held
          ? `MediDesk blocked a time that is held for a waitlist offer (${item.bookingNo}). The hold was kept. Please contact the clinician.`
          : `MediDesk blocked a time that is already booked (${item.bookingNo}). The booking was kept. Please contact the patient or the clinician.`,
        item.held
          ? `MediDesk hat eine reservierte Zeit gesperrt (${item.bookingNo}). Die Reservierung bleibt bestehen. Bitte klären.`
          : `MediDesk hat eine bereits gebuchte Zeit gesperrt (${item.bookingNo}). Die Buchung bleibt bestehen. Bitte klären.`)
    }
    for (const other of used.slice(index + 1).filter(clashes)) {
      raiseAlert(state, item.id, other.id,
        `Two bookings now overlap in one calendar (${item.bookingNo} and ${other.bookingNo}). Both were kept. Please contact a patient or the clinician.`,
        `Zwei Buchungen überschneiden sich (${item.bookingNo} und ${other.bookingNo}). Beide bleiben bestehen. Bitte klären.`)
    }
  })
}

/** R14: for availability, MediDesk's copy always replaces ClinicBook's. Booked appointments are kept. */
function reconcile(state: State) {
  state.blocks = state.mdEntries
    .filter((e) => e.kind === 'block')
    .map(({ id, clinicianId, start, durationMin }) => ({ id, clinicianId, start, durationMin }))
  alertConflicts(state)
}

/** One synchronisation attempt (R13, R15, R27). */
export function attemptSync(state: State) {
  const sync = state.sync
  if (!sync.connected) {
    sync.failedRetries = sync.failing ? sync.failedRetries + 1 : 0
    sync.failing = true
    sync.errorShown = sync.failedRetries >= RETRIES_BEFORE_ERROR
    sync.nextAttemptAt = state.now + RETRY_EVERY
    return
  }
  const batch = [...sync.pending].sort((a, b) => a.seq - b.seq)
  for (const change of batch) {
    apply(state, change, batch)
    state.wire.push({ ...change, deliveredAt: state.now })
  }
  Object.assign(sync, { pending: [], failing: false, failedRetries: 0, errorShown: false, nextAttemptAt: undefined, lastSyncAt: state.now })
  reconcile(state)
}

export function runSyncCheck(state: State) {
  if (state.sync.connected) attemptSync(state)
}

export function setConnected(state: State, connected: boolean) {
  state.sync.connected = connected
}

/** Demo helper: make ClinicBook's availability differ from MediDesk's for one slot. */
export function introduceMismatch(state: State, clinicianId: string, start: number) {
  state.blocks.push({ id: `stale-${nextSeq(state)}`, clinicianId, start, durationMin: 15 })
  scheduleAttempt(state)
}

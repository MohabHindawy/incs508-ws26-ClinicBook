// F3: BR-01 (what each role sees) and BR-02 (what each role does), kept as data
// so the code can be read side by side with the tables in the SRS.
import { fail, TYPE_RULES, USERS, userById } from './model.ts'
import type { Appointment, ApptStatus, ApptType, Result, Role, State, User, WaitlistEntry } from './model.ts'
import { isTaken, providersFor, slotStarts } from './slots.ts'

export type Scope = 'All' | 'Own' | 'None'
export type DataItem = 'time' | 'type' | 'clinician' | 'identity' | 'contact' | 'waitlist' | 'counselling'
export type Action = 'book' | 'reschedule' | 'cancel' | 'waitlist'

type Row = Record<Role, Scope>
const row = (patient: Scope, receptionist: Scope, physician: Scope, nurse: Scope, psychologist: Scope): Row => ({
  patient, receptionist, physician, nurse, psychologist,
})

export const BR01: Record<DataItem, Row> = {
  // The patient's "All*" for time means free/taken only, which slotView() provides.
  time: row('Own', 'All', 'Own', 'Own', 'Own'),
  type: row('Own', 'All', 'Own', 'Own', 'Own'),
  clinician: row('Own', 'All', 'Own', 'Own', 'Own'),
  identity: row('Own', 'All', 'Own', 'Own', 'Own'),
  contact: row('Own', 'All', 'None', 'None', 'None'),
  waitlist: row('Own', 'All', 'None', 'None', 'None'),
  counselling: row('Own', 'All', 'None', 'None', 'Own'),
}

export const BR02: Record<Action, Row> = {
  book: row('Own', 'All', 'None', 'None', 'None'),
  reschedule: row('Own', 'All', 'Own', 'None', 'Own'),
  cancel: row('Own', 'All', 'Own', 'None', 'Own'),
  waitlist: row('Own', 'All', 'None', 'None', 'None'), // join or leave
}

type Target = Pick<Appointment, 'patientId'> & Partial<Pick<Appointment, 'clinicianId'>>

export function isOwn(user: User, target: Target): boolean {
  if (user.role === 'patient') return target.patientId === user.id
  if (user.role === 'nurse') return target.clinicianId === user.id || (user.pairedWith ?? []).includes(target.clinicianId ?? '')
  return target.clinicianId === user.id
}

const allows = (scope: Scope, user: User, target: Target) => scope === 'All' || (scope === 'Own' && isOwn(user, target))

export const canDo = (user: User, action: Action, target: Target) => allows(BR02[action][user.role], user, target)

/** R07: refuse and remember any request BR-02 does not allow. */
export function deny(state: State, actorId: string, action: string): Result<never> {
  state.denials.push({ at: state.now, actorId, action })
  return fail('ACCESS_DENIED', 'Access denied: your role is not allowed to do this.',
    'Zugriff verweigert: Ihre Rolle darf das nicht.')
}

/** A record as one role receives it. A hidden field is absent, not merely hidden on screen. */
export interface AppointmentView {
  id: string
  start: number
  durationMin: number
  bookingNo: string
  status: ApptStatus
  type?: ApptType
  clinician?: string
  clinicianId?: string
  patientId?: string
  patientName?: string
  universityId?: string
  patientContact?: string
  counselling?: boolean
  confirmed?: boolean
}

export function visibleAppointments(state: State, viewerId: string): AppointmentView[] {
  const viewer = userById(viewerId)
  const sees = (item: DataItem, a: Appointment) => allows(BR01[item][viewer.role], viewer, a)
  return state.appointments
    .filter((a) => sees('time', a))
    .sort((a, b) => a.start - b.start)
    .map((a) => {
      const patient = userById(a.patientId)
      const view: AppointmentView = {
        id: a.id, start: a.start, durationMin: a.durationMin, bookingNo: a.bookingNo, status: a.status,
        confirmed: a.confirmedAt !== undefined,
      }
      if (sees('type', a)) view.type = a.type
      if (sees('clinician', a)) Object.assign(view, { clinician: userById(a.clinicianId).name, clinicianId: a.clinicianId })
      if (sees('identity', a)) Object.assign(view, { patientId: patient.id, patientName: patient.name, universityId: patient.universityId })
      if (sees('contact', a)) view.patientContact = `${patient.email} · ${patient.phone}`
      if (a.type === 'counselling' && sees('counselling', a)) view.counselling = true
      return view
    })
}

/** BR-01 waitlist entries: the patient's own, or all of them for reception. */
export function visibleWaitlist(state: State, viewerId: string): WaitlistEntry[] {
  const viewer = userById(viewerId)
  return state.waitlist
    .filter((w) => allows(BR01.waitlist[viewer.role], viewer, { patientId: w.patientId }))
    .sort((a, b) => a.joinedAt - b.joinedAt)
}

export interface HoldView {
  id: string
  start: number
  durationMin: number
  bookingNo: string
  type?: ApptType
  clinician?: string
  patientName?: string
  expiresAt?: number
}

/**
 * Held slots on a staff schedule. A hold reveals a waitlist entry, so only a role that may see entries gets
 * the person and type. A clinician learns that the time is taken, nothing else.
 */
export function visibleHolds(state: State, viewerId: string): HoldView[] {
  const viewer = userById(viewerId)
  if (viewer.role === 'patient') return []
  return state.holds
    .filter((h) => h.status === 'active' && allows(BR01.time[viewer.role], viewer, h))
    .map((h) => {
      const view: HoldView = { id: h.id, start: h.start, durationMin: h.durationMin, bookingNo: h.bookingNo }
      if (BR01.waitlist[viewer.role] === 'All') {
        Object.assign(view, {
          type: h.type, clinician: userById(h.clinicianId).name, patientName: userById(h.patientId).name, expiresAt: h.expiresAt,
        })
      }
      return view
    })
}

export interface SlotView {
  start: number
  status: 'free' | 'taken'
}

/** The booking view: only free or taken, never who or what (BR-01 patient exception). */
export function slotView(state: State, viewerId: string, type: ApptType, day: number, ignoreApptId?: string): SlotView[] {
  // A physician or psychologist reschedules within their own calendar only.
  const ownOnly = ['physician', 'psychologist'].includes(userById(viewerId).role)
  const providers = providersFor(type).filter((p) => !ownOnly || p.id === viewerId)
  return slotStarts(type, day).map((start) => ({
    start,
    status: providers.some((p) => !isTaken(state, p.id, start, TYPE_RULES[type].durationMin, ignoreApptId))
      ? 'free' as const
      : 'taken' as const,
  }))
}

export const patients = () => USERS.filter((u) => u.role === 'patient' && u.active)

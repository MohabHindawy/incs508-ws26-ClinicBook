// Shared types, demo users and the business-rule values from SRS section 5.5.

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export type Role = 'patient' | 'receptionist' | 'physician' | 'nurse' | 'psychologist'
export type Lang = 'en' | 'de'
export type ApptType = 'general' | 'nurse' | 'counselling'

export interface Text {
  en: string
  de: string
}

export interface User {
  id: string
  name: string
  role: Role
  universityId: string
  email: string
  phone: string
  active: boolean
  lang: Lang
  /** Nurse only: the physicians the nurse is paired with (BR-01 "Own"). */
  pairedWith?: string[]
}

const staff = (id: string, name: string, role: Role, extra: Partial<User> = {}): User => ({
  id, name, role, universityId: `STF-${id}`, email: `${id}@uni.example`, phone: '',
  active: true, lang: 'en', ...extra,
})

const patient = (id: string, name: string, universityId: string, lang: Lang, phone: string, active = true): User => ({
  id, name, role: 'patient', universityId, email: `${id}@students.uni.example`, phone, active, lang,
})

// All people are fictional demo data, except the stakeholder names taken from the case.
export const USERS: User[] = [
  patient('lena', 'Lena Hoffmann', 'S-204117', 'de', '+49 151 0000 1001'),
  patient('omar', 'Omar Hassan', 'E-001982', 'en', '+49 151 0000 1002'),
  patient('sofia', 'Sofia Rossi', 'S-207745', 'en', '+49 151 0000 1003'),
  patient('max', 'Max Berger (deactivated)', 'S-199001', 'de', '+49 151 0000 1004', false),
  staff('novak', 'Jana Novak', 'receptionist'),
  staff('haddad', 'Dr. Samir Haddad', 'physician'),
  staff('weber', 'Dr. Anna Weber', 'physician'),
  staff('becker', 'Nurse Tom Becker', 'nurse', { pairedWith: ['haddad'] }),
  staff('lindgren', 'Ms. Eva Lindgren', 'psychologist'),
]

export function userById(id: string): User {
  const user = USERS.find((u) => u.id === id)
  if (!user) throw new Error(`Unknown user ${id}`)
  return user
}

// BR-07 booking rules.
export interface TypeRule {
  durationMin: number
  /** Slot start grid, in minutes after midnight. */
  firstStart: number
  lastStart: number
  step: number
  windowDays: number
  providerRole: Role
  label: Text
}

export const TYPE_RULES: Record<ApptType, TypeRule> = {
  general: {
    durationMin: 15, firstStart: 8 * 60, lastStart: 15 * 60 + 45, step: 15, windowDays: 14,
    providerRole: 'physician', label: { en: 'General consultation', de: 'Allgemeine Sprechstunde' },
  },
  nurse: {
    durationMin: 15, firstStart: 8 * 60, lastStart: 15 * 60 + 45, step: 15, windowDays: 14,
    providerRole: 'nurse', label: { en: 'Nurse appointment', de: 'Termin bei der Pflegekraft' },
  },
  counselling: {
    // BR-07 fixes only the last start (15:10). The hourly :10 grid is a prototype decision.
    durationMin: 50, firstStart: 8 * 60 + 10, lastStart: 15 * 60 + 10, step: 60, windowDays: 28,
    providerRole: 'psychologist', label: { en: 'Counselling', de: 'Beratungsgespräch' },
  },
}

export const MIN_LEAD = HOUR // BR-07: earliest booking is 1 h ahead
export const MAX_FUTURE = 2 // BR-07 per-patient limit
export const MAX_FUTURE_COUNSELLING = 1
export const MAX_WAITLIST = 3 // BR-10 maximum active entries (assumed, TBD-12)
export const HOLD_FOR = 15 * MINUTE // BR-10 hold duration (assumed, TBD-12)
export const OFFER_LEAD = 2 * HOUR // BR-10 minimum lead time for an offer (assumed, TBD-12)
export const SYNC_DELAY = 20_000 // within the BR-09 60 s propagation time
export const RETRY_EVERY = MINUTE // BR-09
export const RETRIES_BEFORE_ERROR = 3 // BR-09
export const LOCATION = 'University Health Center (UHC), Berlin'

export type ApptStatus = 'booked' | 'cancelled'

export interface Appointment {
  id: string
  bookingNo: string
  patientId: string
  type: ApptType
  clinicianId: string
  start: number
  durationMin: number
  status: ApptStatus
  confirmedAt?: number
}

export interface Block {
  id: string
  clinicianId: string
  start: number
  durationMin: number
}

export type ReminderKind = '48h' | '3h'

export interface Reminder {
  id: string
  apptId: string
  kind: ReminderKind
  scheduledAt: number
  /** Time the mail server will receive it (scheduled time plus simulated delay). */
  dispatchAt: number
  status: 'pending' | 'sent' | 'withdrawn'
  token?: string
}

/** BR-08: the only data an outgoing message may contain. */
export interface NeutralFields {
  date: string
  time: string
  location: string
  bookingNo: string
}

export interface Email {
  id: string
  kind: 'reminder-48h' | 'reminder-3h' | 'offer'
  /** Delivery envelope only. It is never part of the message content. */
  to: string
  lang: Lang
  subject: string
  body: string
  scheduledAt: number
  sentAt: number
  confirmToken?: string
  cancelToken?: string
  offerToken?: string
}

export interface ConfirmLink {
  apptId: string
  forStart: number
  used: boolean
}

/** BR-10: a request for a slot of one type within a range of whole days. */
export interface WaitlistEntry {
  id: string
  patientId: string
  type: ApptType
  from: number
  to: number
  joinedAt: number
  /** Slots whose hold for this entry ended without acceptance. They are never offered to it again. */
  declined: string[]
}

/** A released slot kept for one waitlist entry (R18). Accepted, it becomes the appointment with the same id. */
export interface Hold {
  id: string
  bookingNo: string
  entryId: string
  patientId: string
  type: ApptType
  clinicianId: string
  start: number
  durationMin: number
  placedAt: number
  expiresAt: number
  token: string
  status: 'active' | 'accepted' | 'expired' | 'withdrawn'
}

/** What happened to one released slot, for the P-SlotRelease view. */
export interface Release {
  at: number
  clinicianId: string
  type: ApptType
  start: number
  outcome: 'held' | 'too-late' | 'nobody'
  patientId?: string
  skipped: { patientId: string; reason: 'limit' | 'declined' | 'has-offer' }[]
}

export type MdStatus = 'booked' | 'confirmed' | 'held' | 'cancelled' | 'blocked'

export interface MdEntry {
  id: string
  kind: 'appointment' | 'block'
  clinicianId: string
  start: number
  durationMin: number
  type?: ApptType
  status: MdStatus
  bookingNo?: string
  patientName?: string
  universityId?: string
}

/** BR-09: exactly the data items allowed to cross between the two systems. */
export interface WireData {
  date: string
  time: string
  durationMin: number
  appointmentType?: ApptType
  clinician: string
  status: MdStatus | 'free'
  bookingNo?: string
  patientName?: string
  universityId?: string
}

export interface Change {
  seq: number
  direction: 'to-medidesk' | 'to-clinicbook'
  createdAt: number
  op: 'upsert' | 'confirm' | 'release' | 'block' | 'unblock' | 'md-cancel' | 'md-move'
  refId: string
  clinicianId: string
  start: number
  durationMin: number
  data: WireData
}

export interface WireMessage extends Change {
  deliveredAt: number
}

export interface SyncState {
  connected: boolean
  pending: Change[]
  nextAttemptAt?: number
  failing: boolean
  failedRetries: number
  errorShown: boolean
  lastSyncAt?: number
}

export interface Alert {
  id: string
  at: number
  apptId: string
  blockId: string
  message: Text
  dismissed: boolean
}

export interface Denial {
  at: number
  actorId: string
  action: string
}

export interface State {
  now: number
  seq: number
  appointments: Appointment[]
  /** ClinicBook's own copy of the time MediDesk has blocked. */
  blocks: Block[]
  mdEntries: MdEntry[]
  sync: SyncState
  wire: WireMessage[]
  alerts: Alert[]
  reminders: Reminder[]
  emails: Email[]
  confirmLinks: Record<string, ConfirmLink>
  cancelLinks: Record<string, string>
  waitlist: WaitlistEntry[]
  holds: Hold[]
  releases: Release[]
  languages: Record<string, Lang>
  mailDegraded: boolean
  denials: Denial[]
}

export function createState(now: number): State {
  return {
    now, seq: 1000, appointments: [], blocks: [], mdEntries: [],
    sync: { connected: true, pending: [], failing: false, failedRetries: 0, errorShown: false },
    wire: [], alerts: [], reminders: [], emails: [], confirmLinks: {}, cancelLinks: {},
    waitlist: [], holds: [], releases: [], languages: Object.fromEntries(USERS.map((u) => [u.id, u.lang])),
    mailDegraded: false, denials: [],
  }
}

export function nextSeq(state: State): number {
  state.seq += 1
  return state.seq
}

export type Result<T = undefined> =
  | { ok: true; value: T }
  | { ok: false; code: string; message: Text }

export const ok = <T>(value: T): Result<T> => ({ ok: true, value })
export const fail = (code: string, en: string, de: string): Result<never> => ({ ok: false, code, message: { en, de } })

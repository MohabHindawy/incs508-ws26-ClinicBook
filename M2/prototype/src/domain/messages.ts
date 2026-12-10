// F2 reminders and every outgoing message. R09 holds by construction: the templates
// receive NeutralFields only, so they have no way to mention a person, type or clinician.
import { fail, HOUR, LOCATION, MINUTE, nextSeq, ok, userById } from './model.ts'
import type { Appointment, Email, Hold, Lang, NeutralFields, ReminderKind, Result, State } from './model.ts'
import { pushAppointment } from './sync.ts'

const locale = (lang: Lang) => (lang === 'de' ? 'de-DE' : 'en-GB')

export const formatDate = (time: number, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(time)

export const formatTime = (time: number, lang: Lang = 'en') =>
  new Intl.DateTimeFormat(locale(lang), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(time)

export const neutralFields = (appt: Pick<Appointment, 'start' | 'bookingNo'>, lang: Lang): NeutralFields => ({
  date: formatDate(appt.start, lang),
  time: formatTime(appt.start, lang),
  location: LOCATION,
  bookingNo: appt.bookingNo,
})

function template(kind: Email['kind'], lang: Lang, f: NeutralFields): { subject: string; body: string } {
  const details = lang === 'de'
    ? `Datum: ${f.date}\nUhrzeit: ${f.time}\nOrt: ${f.location}\nBuchungsnummer: ${f.bookingNo}`
    : `Date: ${f.date}\nTime: ${f.time}\nLocation: ${f.location}\nBooking number: ${f.bookingNo}`
  // R19: an offer says nothing beyond the neutral fields. Its subject only names the message.
  if (kind === 'offer') return { subject: lang === 'de' ? 'Terminangebot' : 'Appointment offer', body: details }
  return lang === 'de'
    ? { subject: 'Termin-Erinnerung', body: `Erinnerung an Ihren Termin.\n\n${details}` }
    : { subject: 'Appointment reminder', body: `This is a reminder of your appointment.\n\n${details}` }
}

/** Simulated hand-over time to the University mail server. A degraded server delays every fifth message. */
export const deliveryDelay = (n: number, degraded: boolean) =>
  degraded && n % 5 === 0 ? 14 * MINUTE : ((n * 37) % 180) * 1000

const LEAD: Record<ReminderKind, number> = { '48h': 48 * HOUR, '3h': 3 * HOUR }

/** R04: two reminders, skipping any whose send time is already in the past. */
export function scheduleReminders(state: State, appt: Appointment) {
  for (const kind of ['48h', '3h'] as const) {
    const scheduledAt = appt.start - LEAD[kind]
    if (scheduledAt < state.now) continue
    const n = nextSeq(state)
    state.reminders.push({
      id: `rem-${n}`, apptId: appt.id, kind, scheduledAt,
      dispatchAt: scheduledAt + deliveryDelay(n, state.mailDegraded), status: 'pending',
    })
  }
}

export function withdrawReminders(state: State, apptId: string) {
  // One-time confirm links die with the reminders, even if the old time is chosen again.
  for (const [token, link] of Object.entries(state.confirmLinks)) if (link.apptId === apptId) delete state.confirmLinks[token]
  for (const r of state.reminders) if (r.apptId === apptId && r.status === 'pending') r.status = 'withdrawn'
}

export function setMailDegraded(state: State, degraded: boolean) {
  state.mailDegraded = degraded
  for (const r of state.reminders) {
    if (r.status === 'pending') r.dispatchAt = Math.max(state.now, r.scheduledAt + deliveryDelay(Number(r.id.slice(4)), degraded))
  }
}

const newToken = () => crypto.randomUUID()

function sendEmail(
  state: State, appt: Pick<Appointment, 'id' | 'patientId' | 'start' | 'bookingNo'>, kind: Email['kind'], scheduledAt: number,
  links = false, offerToken?: string,
) {
  const lang = state.languages[appt.patientId]
  const email: Email = {
    id: `mail-${nextSeq(state)}`, kind, lang,
    to: userById(appt.patientId).email,
    ...template(kind, lang, neutralFields(appt, lang)),
    scheduledAt, sentAt: state.now, offerToken,
  }
  if (links) { // R05: only the 48 h reminder carries links
    email.confirmToken = newToken()
    email.cancelToken = newToken()
    state.confirmLinks[email.confirmToken] = { apptId: appt.id, forStart: appt.start, used: false }
    state.cancelLinks[email.cancelToken] = appt.id
  }
  state.emails.push(email)
}

export function sendReminder(state: State, reminderId: string) {
  const reminder = state.reminders.find((r) => r.id === reminderId)
  const appt = state.appointments.find((a) => a.id === reminder?.apptId)
  if (!reminder || !appt) return
  reminder.status = 'sent'
  reminder.dispatchAt = state.now // the actual send time shown in the send log
  sendEmail(state, appt, reminder.kind === '48h' ? 'reminder-48h' : 'reminder-3h', reminder.scheduledAt, reminder.kind === '48h')
}

/** R19: sent at once when a hold is placed. The Accept link carries the hold's token. */
export const sendOffer = (state: State, hold: Hold) => sendEmail(state, hold, 'offer', state.now, false, hold.token)

const linkInvalid = () => fail('LINK_INVALID', 'This link is no longer valid.', 'Dieser Link ist nicht mehr gültig.')
const started = () => fail('ALREADY_STARTED', 'The appointment time has passed, so it cannot be confirmed.',
  'Die Terminzeit ist vorbei. Eine Bestätigung ist nicht mehr möglich.')

/** R05: works without login and returns nothing but the neutral fields. */
export function confirmAttendance(state: State, token: string, lang: Lang): Result<NeutralFields> {
  const link = state.confirmLinks[token]
  if (!link) return linkInvalid()
  if (link.used) return fail('LINK_USED', 'This link has already been used. Nothing was changed.',
    'Dieser Link wurde bereits verwendet. Es wurde nichts geändert.')
  const appt = state.appointments.find((a) => a.id === link.apptId)
  if (!appt || appt.status === 'cancelled' || appt.start !== link.forStart) return linkInvalid()
  if (state.now >= appt.start) return started()
  link.used = true
  appt.confirmedAt = state.now
  pushAppointment(state, appt, 'confirm') // BR-09: the booking status crosses
  return ok(neutralFields(appt, lang))
}

/** R25: the cancel link only identifies the appointment. Cancelling needs login (R03) and follows R23. */
export function openCancelLink(state: State, token: string): Result<string> {
  const appt = state.appointments.find((a) => a.id === state.cancelLinks[token])
  return appt && appt.status === 'booked' ? ok(appt.id) : linkInvalid()
}

export interface Delivery {
  scheduledAt: number
  sentAt: number
}

export const DELIVERY_LIMIT = 10 * MINUTE

/** R06: share of reminders handed over within 10 minutes of the scheduled time. */
export function deliveryCompliance(log: Delivery[]) {
  const within = log.filter((d) => d.sentAt - d.scheduledAt <= DELIVERY_LIMIT).length
  const withinPercent = log.length ? (within / log.length) * 100 : 100
  return { total: log.length, within, withinPercent, passes: withinPercent >= 99 }
}

export const loadTest = (count: number, degraded: boolean): Delivery[] =>
  Array.from({ length: count }, (_, i) => ({ scheduledAt: i * 1000, sentAt: i * 1000 + deliveryDelay(i, degraded) }))

// Acceptance tests taken from the "Verification Test" column of SRS section 6.
import { describe, expect, it } from 'vitest'
import { canDo, slotView, visibleAppointments, visibleHistory } from './access.ts'
import { book, cancel, markArrival, reschedule, signIn } from './booking.ts'
import { advance } from './clock.ts'
import { confirmAttendance, deliveryCompliance, loadTest, openCancelLink, setMailDegraded } from './messages.ts'
import { createState, DAY, HOUR, MINUTE, userById, type ApptType, type Result, type State } from './model.ts'
import { introduceMismatch, mdBlock, mdCancelAppointment, mdMoveAppointment, runSyncCheck, setConnected } from './sync.ts'
import { decryptRecord, encryptRecord, newKey } from './vault.ts'

// Monday 7 December 2026, 09:00 local time.
const NOW = new Date(2026, 11, 7, 9, 0).getTime()
const on = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime()

function must<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`${result.code}: ${result.message.en}`)
  return result.value
}
const code = (result: Result<unknown>) => (result.ok ? 'OK' : result.code)

const request = (state: State, type: ApptType, start: number, patientId = 'lena', actorId = patientId, clinicianId?: string) =>
  book(state, actorId, { patientId, type, start, clinicianId })

describe('R01 booking within BR-07', () => {
  it('accepts counselling 27 days ahead', () => {
    // Booked on Tuesday 8 December, because 27 days after a Monday is a closed Sunday.
    expect(code(request(createState(NOW + DAY), 'counselling', on(8, 10, 10) + 27 * DAY))).toBe('OK')
  })

  it('refuses a general consultation 15 days ahead', () => {
    expect(code(request(createState(NOW), 'general', on(22, 10)))).toBe('OUTSIDE_WINDOW')
  })

  it('refuses a booking 30 minutes ahead', () => {
    expect(code(request(createState(NOW), 'general', on(7, 9, 30)))).toBe('OUTSIDE_WINDOW')
  })

  it('refuses weekends, times outside the slot grid and a start after the last slot', () => {
    expect(code(request(createState(NOW), 'general', on(12, 10)))).toBe('OUTSIDE_HOURS')
    expect(code(request(createState(NOW), 'general', on(8, 10, 5)))).toBe('OUTSIDE_HOURS')
    expect(code(request(createState(NOW), 'general', on(8, 16)))).toBe('OUTSIDE_HOURS')
    expect(code(request(createState(NOW), 'counselling', on(8, 15, 10)))).toBe('OK')
  })

  it('refuses a third future appointment', () => {
    const s = createState(NOW)
    must(request(s, 'general', on(8, 10)))
    must(request(s, 'nurse', on(9, 10)))
    expect(code(request(s, 'general', on(10, 10)))).toBe('LIMIT_FUTURE')
  })

  it('refuses a second future counselling appointment', () => {
    const s = createState(NOW)
    must(request(s, 'counselling', on(8, 10, 10)))
    expect(code(request(s, 'counselling', on(9, 10, 10)))).toBe('LIMIT_COUNSELLING')
  })

  it('lets reception book for a patient', () => {
    const appt = must(request(createState(NOW), 'general', on(8, 10), 'omar', 'novak'))
    expect(appt.patientId).toBe('omar')
    expect(appt.bookingNo).toMatch(/^CB-\d+$/)
  })

  it('never double-books a clinician: the second physician takes the same time, a third request is taken', () => {
    const s = createState(NOW)
    const a = must(request(s, 'general', on(8, 10), 'lena'))
    const b = must(request(s, 'general', on(8, 10), 'omar'))
    expect(a.clinicianId).not.toBe(b.clinicianId)
    expect(code(request(s, 'general', on(8, 10), 'sofia'))).toBe('SLOT_TAKEN')
  })
})

describe('R02 reschedule and cancel until the start time', () => {
  it('cancels 1 minute before the start and frees the slot at once', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'nurse', on(8, 10)))
    advance(s, appt.start - MINUTE)
    must(cancel(s, 'lena', appt.id))
    expect(slotView(s, 'omar', 'nurse', on(8, 0)).find((x) => x.start === appt.start)?.status).toBe('free')
  })

  it('refuses cancelling after the start time', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'nurse', on(8, 10)))
    advance(s, appt.start + MINUTE)
    expect(code(cancel(s, 'lena', appt.id))).toBe('ALREADY_STARTED')
  })

  it('reschedules a nurse appointment to a nurse slot only and keeps the booking number', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'nurse', on(8, 10)))
    const moved = must(reschedule(s, 'lena', appt.id, on(9, 11)))
    expect(moved.type).toBe('nurse')
    expect(moved.clinicianId).toBe('becker')
    expect(moved.bookingNo).toBe(appt.bookingNo)
    expect(slotView(s, 'omar', 'nurse', on(8, 0)).find((x) => x.start === on(8, 10))?.status).toBe('free')
  })

  it('leaves the original appointment unchanged when a reschedule fails', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'nurse', on(8, 10)))
    must(request(s, 'nurse', on(9, 11), 'omar'))
    expect(code(reschedule(s, 'lena', appt.id, on(9, 11)))).toBe('SLOT_TAKEN')
    expect(s.appointments.find((a) => a.id === appt.id)?.start).toBe(on(8, 10))
  })

  it('allows a patient to reschedule 2 hours before the start', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, appt.start - 2 * HOUR)
    expect(code(reschedule(s, 'lena', appt.id, on(9, 10)))).toBe('OK')
  })
})

describe('R03 university single sign-on', () => {
  it('rejects a deactivated university account', () => {
    expect(code(signIn('max'))).toBe('ACCOUNT_INACTIVE')
  })

  it('accepts an active account', () => {
    expect(must(signIn('lena')).role).toBe('patient')
  })
})

describe('R04 reminders 48 h and 3 h before', () => {
  const sentFor = (s: State) => s.emails.filter((e) => e.kind !== 'warning').map((e) => e.kind)

  it('sends two e-mails for an appointment 5 days ahead', () => {
    const s = createState(NOW)
    must(request(s, 'general', on(12 + 2, 9)))
    advance(s, on(14, 9))
    expect(sentFor(s)).toEqual(['reminder-48h', 'reminder-3h'])
  })

  it('sends only the 3 h e-mail for an appointment 24 hours ahead', () => {
    const s = createState(NOW)
    must(request(s, 'general', NOW + DAY))
    advance(s, NOW + DAY)
    expect(sentFor(s)).toEqual(['reminder-3h'])
  })

  it('withdraws both reminders and creates two new ones on reschedule', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(11, 10)))
    must(reschedule(s, 'lena', appt.id, on(15, 11)))
    expect(s.reminders.filter((r) => r.status === 'withdrawn')).toHaveLength(2)
    const pending = s.reminders.filter((r) => r.status === 'pending')
    expect(pending.map((r) => r.scheduledAt)).toEqual([on(15, 11) - 48 * HOUR, on(15, 11) - 3 * HOUR])
  })

  it('withdraws reminders on cancellation', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(11, 10)))
    must(cancel(s, 'lena', appt.id))
    advance(s, on(11, 10))
    expect(s.emails).toHaveLength(0)
  })

  it('uses the language the patient selected', () => {
    const s = createState(NOW)
    must(request(s, 'general', on(11, 10), 'omar'))
    advance(s, on(9, 11))
    expect(s.emails[0].lang).toBe('en')
    expect(s.emails[0].subject).toContain('Appointment reminder')
  })
})

describe('R05 one-time confirm link and cancel link', () => {
  function reminded() {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(11, 10)))
    advance(s, on(9, 10, 30))
    return { s, appt, mail: s.emails[0] }
  }

  it('puts both links in the 48 h reminder only', () => {
    const { s, mail } = reminded()
    expect(mail.confirmToken).toBeTruthy()
    expect(mail.cancelToken).toBeTruthy()
    advance(s, on(11, 10))
    expect(s.emails[1].confirmToken).toBeUndefined()
  })

  it('confirms without login and returns only the neutral fields', () => {
    const { s, appt, mail } = reminded()
    const page = must(confirmAttendance(s, mail.confirmToken!, 'en'))
    expect(Object.keys(page).sort()).toEqual(['bookingNo', 'date', 'location', 'time'])
    expect(s.appointments.find((a) => a.id === appt.id)?.confirmedAt).toBe(s.now)
  })

  it('does nothing when the same link is used again', () => {
    const { s, appt, mail } = reminded()
    must(confirmAttendance(s, mail.confirmToken!, 'en'))
    const first = s.appointments.find((a) => a.id === appt.id)!.confirmedAt
    advance(s, s.now + HOUR)
    expect(code(confirmAttendance(s, mail.confirmToken!, 'en'))).toBe('LINK_USED')
    expect(s.appointments.find((a) => a.id === appt.id)!.confirmedAt).toBe(first)
  })

  it('refuses confirmation after the start time', () => {
    const { s, appt, mail } = reminded()
    advance(s, appt.start + MINUTE)
    expect(code(confirmAttendance(s, mail.confirmToken!, 'en'))).toBe('ALREADY_STARTED')
  })

  it('invalidates the old confirm link after a reschedule', () => {
    const { s, appt, mail } = reminded()
    must(reschedule(s, 'lena', appt.id, on(14, 10)))
    expect(code(confirmAttendance(s, mail.confirmToken!, 'en'))).toBe('LINK_INVALID')
  })

  it('maps the cancel link to its appointment, which the app opens only after login', () => {
    const { s, appt, mail } = reminded()
    expect(must(openCancelLink(s, mail.cancelToken!))).toBe(appt.id)
    expect(s.appointments.find((a) => a.id === appt.id)?.status).toBe('booked')
  })
})

describe('R06 99% of reminders delivered within 10 minutes', () => {
  it('passes a 1,000 reminder load test on a healthy mail server', () => {
    const report = deliveryCompliance(loadTest(1000, false))
    expect(report.total).toBe(1000)
    expect(report.passes).toBe(true)
  })

  it('fails the same test when the mail server is degraded', () => {
    const report = deliveryCompliance(loadTest(1000, true))
    expect(report.withinPercent).toBeLessThan(99)
    expect(report.passes).toBe(false)
  })
})

describe('R07 BR-01 visibility and BR-02 actions', () => {
  function seeded() {
    const s = createState(NOW)
    const general = must(request(s, 'general', on(8, 10), 'lena', 'lena', 'haddad'))
    const other = must(request(s, 'general', on(8, 11), 'omar', 'omar', 'weber'))
    const counselling = must(request(s, 'counselling', on(8, 13, 10), 'sofia'))
    return { s, general, other, counselling }
  }

  it('shows a physician only their own appointments and no sign of counselling', () => {
    const { s, general } = seeded()
    const rows = visibleAppointments(s, 'haddad')
    expect(rows.map((r) => r.id)).toEqual([general.id])
    expect(rows[0]).not.toHaveProperty('patientContact')
    expect(rows[0]).not.toHaveProperty('counselling')
    expect(visibleHistory(s, 'haddad')).toEqual([])
  })

  it('never sends no-show status to a clinician, but sends it to reception', () => {
    const { s, general } = seeded()
    advance(s, general.start + HOUR)
    expect(visibleAppointments(s, 'haddad')[0].status).toBe('scheduled')
    expect(visibleAppointments(s, 'novak')[0].status).toBe('no-show')
  })

  it('shows the nurse their own nurse appointments and the paired physician', () => {
    const { s, general } = seeded()
    const nurse = must(request(s, 'nurse', on(8, 12), 'omar'))
    expect(visibleAppointments(s, 'becker').map((r) => r.id)).toEqual([general.id, nurse.id])
  })

  it('shows reception everything including contact details', () => {
    const { s } = seeded()
    const rows = visibleAppointments(s, 'novak')
    expect(rows).toHaveLength(3)
    expect(rows[0].patientContact).toContain('@')
    expect(rows.filter((r) => r.counselling)).toHaveLength(1)
  })

  it('shows the psychologist their own counselling bookings', () => {
    const { s, counselling } = seeded()
    expect(visibleAppointments(s, 'lindgren').map((r) => r.id)).toEqual([counselling.id])
  })

  it('shows patients their own appointments and only free or taken for other slots', () => {
    const { s, general } = seeded()
    expect(visibleAppointments(s, 'lena').map((r) => r.id)).toEqual([general.id])
    for (const slot of slotView(s, 'lena', 'general', on(8, 0))) {
      expect(Object.keys(slot).sort()).toEqual(['start', 'status'])
    }
  })

  it('denies nurse arrival marking, physician booking and acting on another patient', () => {
    const { s, general, other } = seeded()
    expect(code(markArrival(s, 'becker', general.id))).toBe('ACCESS_DENIED')
    expect(code(request(s, 'general', on(9, 10), 'lena', 'haddad'))).toBe('ACCESS_DENIED')
    expect(code(cancel(s, 'lena', other.id))).toBe('ACCESS_DENIED')
    expect(s.denials).toHaveLength(3)
  })

  it('offers a rescheduling physician only times that are free in their own calendar', () => {
    const { s, general } = seeded()
    must(request(s, 'general', on(9, 10), 'omar', 'novak', 'haddad'))
    const at10 = (viewer: string) => slotView(s, viewer, 'general', on(9, 0), general.id).find((x) => x.start === on(9, 10))?.status
    expect(at10('haddad')).toBe('taken')
    expect(at10('lena')).toBe('free') // Dr. Weber is still free
  })

  it('lets a physician cancel only their own appointment', () => {
    const { s, general, other } = seeded()
    expect(canDo(userById('haddad'), 'cancel', other)).toBe(false)
    expect(code(cancel(s, 'haddad', general.id))).toBe('OK')
  })
})

describe('R08 encryption of booking records', () => {
  it('stores no readable patient data and decrypts back', async () => {
    const key = await newKey()
    const record = { patient: 'Lena Hoffmann', type: 'counselling', clinician: 'Ms. Eva Lindgren' }
    const sealed = await encryptRecord(key, record)
    const stored = JSON.stringify(sealed)
    for (const secret of Object.values(record)) expect(stored).not.toContain(secret)
    expect(await decryptRecord(key, sealed)).toEqual(record)
  })
})

describe('R09 neutral messages and pages', () => {
  const forbidden = [
    'Lena', 'Hoffmann', 'S-204117', 'lena@', '+49', 'ounsel', 'Beratung', 'Lindgren', 'Haddad',
    'psycholog', 'general', 'previous', 'history',
  ]
  const clean = (text: string) => forbidden.forEach((word) => expect(text).not.toContain(word))

  it('keeps counselling reminders, confirmation and warning free of identifying data', () => {
    const s = createState(NOW)
    must(request(s, 'counselling', on(11, 10, 10)))
    advance(s, on(9, 11))
    const page = must(confirmAttendance(s, s.emails[0].confirmToken!, 'de'))
    advance(s, on(11, 11))
    expect(s.emails.map((e) => e.kind)).toEqual(['reminder-48h', 'reminder-3h', 'warning'])
    for (const mail of s.emails) clean(`${mail.subject}\n${mail.body}`)
    clean(JSON.stringify(page))
  })

  it('words a counselling reminder exactly like a general one', () => {
    const body = (type: ApptType, start: number) => {
      const s = createState(NOW)
      const appt = must(request(s, type, start))
      advance(s, start)
      return s.emails[0].body.replaceAll(appt.bookingNo, '#').replace(/\d{2}:\d{2}/g, 'T')
    }
    expect(body('counselling', on(11, 10, 10))).toBe(body('general', on(11, 10)))
  })
})

describe('R10 no-show and late cancellation records', () => {
  function today() {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    return { s, appt }
  }

  it('records a no-show 21 minutes after the start without arrival', () => {
    const { s, appt } = today()
    advance(s, appt.start + 21 * MINUTE)
    expect(s.history.map((h) => h.kind)).toEqual(['no-show'])
    expect(s.appointments[0].status).toBe('no-show')
  })

  it('records nothing when arrival is marked at 19 minutes', () => {
    const { s, appt } = today()
    advance(s, appt.start + 19 * MINUTE)
    must(markArrival(s, 'novak', appt.id))
    advance(s, appt.start + HOUR)
    expect(s.history).toHaveLength(0)
  })

  it('records a late cancellation at exactly 3 hours before', () => {
    const { s, appt } = today()
    advance(s, appt.start - 3 * HOUR)
    must(cancel(s, 'lena', appt.id))
    expect(s.history.map((h) => h.kind)).toEqual(['late-cancellation'])
  })

  it('records nothing at 3 hours 1 minute before', () => {
    const { s, appt } = today()
    advance(s, appt.start - 3 * HOUR - MINUTE)
    must(cancel(s, 'lena', appt.id))
    expect(s.history).toHaveLength(0)
  })

  it('never records staff cancellations or reschedulings as late', () => {
    const { s, appt } = today()
    advance(s, appt.start - HOUR)
    must(cancel(s, 'novak', appt.id))
    expect(s.history).toHaveLength(0)
  })
})

describe('R11 no-show correction until 23:59 the same day', () => {
  function noShow() {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, appt.start + 30 * MINUTE)
    return { s, appt }
  }

  it('removes the no-show at 23:59 and keeps the warning', () => {
    const { s, appt } = noShow()
    advance(s, on(8, 23, 59))
    must(markArrival(s, 'novak', appt.id))
    expect(s.history).toHaveLength(0)
    expect(s.appointments[0].status).toBe('arrived')
    expect(s.emails.filter((e) => e.kind === 'warning')).toHaveLength(1)
  })

  it('refuses at 00:00 the next day', () => {
    const { s, appt } = noShow()
    advance(s, on(9, 0, 0))
    expect(code(markArrival(s, 'novak', appt.id))).toBe('CORRECTION_EXPIRED')
    expect(s.history).toHaveLength(1)
  })

  it('refuses arrival marking before the appointment day', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(10, 10)))
    expect(code(markArrival(s, 'novak', appt.id))).toBe('NOT_TODAY')
  })
})

describe('R12 warning e-mail', () => {
  it('sends one warning for a no-show', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, appt.start + DAY)
    const warnings = s.emails.filter((e) => e.kind === 'warning')
    expect(warnings).toHaveLength(1)
    expect(warnings[0].body).toContain(appt.bookingNo)
  })

  it('sends no warning for a late cancellation', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, appt.start - HOUR)
    must(cancel(s, 'lena', appt.id))
    advance(s, appt.start + DAY)
    expect(s.emails.filter((e) => e.kind === 'warning')).toHaveLength(0)
  })
})

describe('BR-05 retention', () => {
  it('deletes late cancellations after 90 days and no-shows after 12 months', () => {
    const s = createState(NOW)
    const missed = must(request(s, 'general', on(8, 10)))
    const late = must(request(s, 'nurse', on(8, 12)))
    advance(s, late.start - HOUR)
    must(cancel(s, 'lena', late.id))
    advance(s, missed.start + 91 * DAY)
    expect(s.history.map((h) => h.kind)).toEqual(['no-show'])
    advance(s, missed.start + 367 * DAY)
    expect(s.history).toHaveLength(0)
  })
})

describe('R13 propagation within 60 seconds with BR-09 data only', () => {
  it('copies a ClinicBook booking to MediDesk within 60 seconds', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, NOW + MINUTE)
    expect(s.mdEntries.find((e) => e.id === appt.id)?.status).toBe('booked')
    expect(Object.keys(s.wire[0].data).sort()).toEqual([
      'appointmentType', 'bookingNo', 'clinician', 'date', 'durationMin', 'patientName', 'status', 'time', 'universityId',
    ])
    expect(JSON.stringify(s.wire)).not.toMatch(/@|\+49|no-show|arrived|late/)
  })

  it('copies a MediDesk calendar change to ClinicBook within 60 seconds', () => {
    const s = createState(NOW)
    mdBlock(s, 'weber', on(8, 10), 60)
    advance(s, NOW + MINUTE)
    expect(s.blocks).toHaveLength(1)
  })

  it('applies a MediDesk cancellation without marking it late', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, appt.start - HOUR)
    mdCancelAppointment(s, appt.id)
    advance(s, s.now + MINUTE)
    expect(s.appointments[0].status).toBe('cancelled')
    expect(s.history).toHaveLength(0)
    expect(s.reminders.filter((r) => r.status === 'pending')).toHaveLength(0)
  })

  it('does not send arrival or no-show status to MediDesk', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, appt.start + HOUR)
    expect(s.wire).toHaveLength(1)
  })
})

describe('R14 MediDesk wins', () => {
  it('replaces a differing ClinicBook availability with MediDesk availability', () => {
    const s = createState(NOW)
    introduceMismatch(s, 'weber', on(8, 10))
    expect(s.blocks).toHaveLength(1)
    runSyncCheck(s)
    expect(s.blocks).toHaveLength(0)
  })

  it('keeps a booked appointment and alerts reception when MediDesk blocks its slot', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, NOW + MINUTE)
    mdBlock(s, appt.clinicianId, on(8, 10), 15)
    advance(s, NOW + 2 * MINUTE)
    expect(s.appointments[0].status).toBe('booked')
    expect(s.alerts).toHaveLength(1)
    expect(s.alerts[0].apptId).toBe(appt.id)
  })
})

describe('R15 retry, error and ordered replay', () => {
  it('shows the error after 3 failed retries, keeps retrying, then replays in order', () => {
    const s = createState(NOW)
    setConnected(s, false)
    const appt = must(request(s, 'general', on(8, 10)))
    must(reschedule(s, 'lena', appt.id, on(9, 10)))
    advance(s, NOW + 20_000 + 2 * MINUTE)
    expect(s.sync.errorShown).toBe(false)
    advance(s, NOW + 20_000 + 3 * MINUTE)
    expect(s.sync.errorShown).toBe(true)
    advance(s, NOW + HOUR)
    expect(s.sync.failedRetries).toBeGreaterThan(50)
    setConnected(s, true)
    advance(s, s.now + MINUTE)
    expect(s.sync.errorShown).toBe(false)
    expect(s.sync.pending).toHaveLength(0)
    expect(s.wire.map((w) => w.seq)).toEqual([...s.wire.map((w) => w.seq)].sort((a, b) => a - b))
    expect(s.mdEntries.find((e) => e.id === appt.id)?.start).toBe(on(9, 10))
  })
})

describe('F5 both systems changed before synchronising', () => {
  function outage() {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 11), 'omar', 'omar', 'weber'))
    advance(s, NOW + MINUTE)
    setConnected(s, false)
    return { s, appt }
  }

  function reconnect(s: State) {
    setConnected(s, true)
    advance(s, s.now + 2 * MINUTE)
  }

  function sameInBoth(s: State, id: string) {
    const cb = s.appointments.find((a) => a.id === id)!
    const md = s.mdEntries.find((e) => e.id === id)!
    expect(md.status).toBe(cb.status === 'cancelled' ? 'cancelled' : 'booked')
    if (cb.status !== 'cancelled') expect(md.start).toBe(cb.start)
    return cb
  }

  it('keeps the MediDesk time when MediDesk moved and ClinicBook rescheduled', () => {
    const { s, appt } = outage()
    must(mdMoveAppointment(s, appt.id, on(8, 11, 30)))
    must(reschedule(s, 'omar', appt.id, on(10, 10)))
    reconnect(s)
    expect(sameInBoth(s, appt.id).start).toBe(on(8, 11, 30))
    expect(s.alerts).toHaveLength(1)
  })

  it('cancels in both when MediDesk cancelled and ClinicBook rescheduled, in either order', () => {
    for (const mediDeskFirst of [true, false]) {
      const { s, appt } = outage()
      if (mediDeskFirst) mdCancelAppointment(s, appt.id)
      must(reschedule(s, 'omar', appt.id, on(10, 10)))
      if (!mediDeskFirst) mdCancelAppointment(s, appt.id)
      reconnect(s)
      expect(sameInBoth(s, appt.id).status).toBe('cancelled')
    }
  })

  it('cancels in both when the patient cancelled and MediDesk moved', () => {
    const { s, appt } = outage()
    must(mdMoveAppointment(s, appt.id, on(8, 11, 30)))
    must(cancel(s, 'omar', appt.id))
    reconnect(s)
    expect(sameInBoth(s, appt.id).status).toBe('cancelled')
  })

  it('alerts reception when a MediDesk move collides with a new ClinicBook booking', () => {
    const { s, appt } = outage()
    must(mdMoveAppointment(s, appt.id, on(8, 11, 30)))
    must(request(s, 'general', on(8, 11, 30), 'lena', 'novak', 'weber'))
    reconnect(s)
    expect(s.appointments.filter((a) => a.status === 'booked' && a.start === on(8, 11, 30))).toHaveLength(2)
    expect(s.alerts).toHaveLength(1)
  })

  it('refuses a MediDesk move onto time MediDesk itself has blocked', () => {
    const { s, appt } = outage()
    mdBlock(s, 'weber', on(8, 12), 60)
    expect(code(mdMoveAppointment(s, appt.id, on(8, 12)))).toBe('SLOT_TAKEN')
  })

  it('applies an earlier MediDesk cancellation even after ClinicBook recorded a no-show', () => {
    const { s, appt } = outage()
    mdCancelAppointment(s, appt.id)
    advance(s, appt.start + 30 * MINUTE)
    reconnect(s)
    expect(sameInBoth(s, appt.id).status).toBe('cancelled')
    expect(s.history).toHaveLength(0)
    expect(s.alerts).toHaveLength(1)
  })
})

describe('review fixes', () => {
  it('BR-05: removes the no-show record from the booking after 12 months', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(8, 10)))
    advance(s, appt.start + 367 * DAY)
    expect(s.appointments).toHaveLength(0)
  })

  it('BR-07: an early arrival mark does not free up the per-patient limit', () => {
    const s = createState(NOW)
    const today = must(request(s, 'general', on(7, 11)))
    must(request(s, 'general', on(9, 10)))
    must(markArrival(s, 'novak', today.id))
    expect(code(request(s, 'general', on(10, 10)))).toBe('LIMIT_FUTURE')
  })

  it('R05: an old confirm link stays dead after rescheduling away and back', () => {
    const s = createState(NOW)
    const appt = must(request(s, 'general', on(11, 10)))
    advance(s, on(9, 10, 30))
    const token = s.emails[0].confirmToken!
    must(reschedule(s, 'lena', appt.id, on(14, 10)))
    must(reschedule(s, 'lena', appt.id, on(11, 10)))
    expect(code(confirmAttendance(s, token, 'en'))).toBe('LINK_INVALID')
  })

  it('R06: the send log records the time the message really left', () => {
    const s = createState(NOW)
    setMailDegraded(s, true)
    for (const [i, day] of [10, 11, 14].entries()) must(request(s, 'general', on(day, 10), ['lena', 'omar', 'sofia'][i]))
    const slow = s.reminders.find((r) => r.dispatchAt - r.scheduledAt > 10 * MINUTE)!
    advance(s, slow.scheduledAt + 12 * MINUTE)
    setMailDegraded(s, false)
    advance(s, s.now + MINUTE)
    const mail = s.emails.find((m) => m.scheduledAt === slow.scheduledAt)!
    expect(s.reminders.find((r) => r.id === slow.id)!.dispatchAt).toBe(mail.sentAt)
  })
})

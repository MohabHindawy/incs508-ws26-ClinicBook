// F6 acceptance tests, taken from the "Verification Test" column of SRS section 6.
import { describe, expect, it } from 'vitest'
import { slotView, visibleHolds, visibleWaitlist } from './access.ts'
import { book, cancel, reschedule } from './booking.ts'
import { advance } from './clock.ts'
import { createState, DAY, HOUR, MINUTE, type Result, type State } from './model.ts'
import { mdBlock, setConnected } from './sync.ts'
import { acceptOffer, activeHolds, joinWaitlist, leaveWaitlist } from './waitlist.ts'

// Monday 7 December 2026, 09:00 local time.
const NOW = new Date(2026, 11, 7, 9, 0).getTime()
const on = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime()
const THU = on(10, 0)
const SLOT = on(10, 10, 10)

function must<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`${result.code}: ${result.message.en}`)
  return result.value
}
const code = (result: Result<unknown>) => (result.ok ? 'OK' : result.code)

/** Thursday's counselling calendar is full: Omar has 10:10 and the rest is blocked in MediDesk. */
function fullDay() {
  const s = createState(NOW)
  const taken = must(book(s, 'omar', { patientId: 'omar', type: 'counselling', start: SLOT }))
  mdBlock(s, 'lindgren', on(10, 8), 130)
  mdBlock(s, 'lindgren', on(10, 11), 300)
  advance(s, NOW + MINUTE)
  return { s, taken }
}

const join = (s: State, patientId: string, actorId = patientId, from = THU, to = THU) =>
  joinWaitlist(s, actorId, { patientId, type: 'counselling', from, to })

/** Lena joined first, Sofia second. */
function waiting() {
  const { s, taken } = fullDay()
  const lena = must(join(s, 'lena'))
  advance(s, s.now + MINUTE)
  const sofia = must(join(s, 'sofia'))
  return { s, taken, lena, sofia }
}

/** Omar cancels, so the slot is held for Lena. */
function held() {
  const world = waiting()
  must(cancel(world.s, 'omar', world.taken.id))
  const [hold] = activeHolds(world.s)
  return { ...world, hold }
}

const statusAt = (s: State, viewer: string) => slotView(s, viewer, 'counselling', THU).find((x) => x.start === SLOT)?.status

describe('R16 join the waitlist', () => {
  it('accepts an entry when no slot of that type is free', () => {
    const { s } = fullDay()
    expect(must(join(s, 'lena')).type).toBe('counselling')
    expect(s.waitlist).toHaveLength(1)
  })

  it('refuses while a free slot exists', () => {
    const { s } = fullDay()
    expect(code(join(s, 'lena', 'lena', on(9, 0), THU))).toBe('SLOT_FREE')
    expect(s.waitlist).toHaveLength(0)
  })

  it('refuses a fourth active entry', () => {
    const { s } = fullDay()
    for (let i = 0; i < 3; i++) must(join(s, 'lena'))
    expect(code(join(s, 'lena'))).toBe('WAITLIST_FULL')
  })

  it('names both conditions when both fail', () => {
    const { s } = fullDay()
    for (let i = 0; i < 3; i++) must(join(s, 'lena'))
    const result = join(s, 'lena', 'lena', on(9, 0), on(9, 0))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message.en).toMatch(/free slot[\s\S]*3 active/)
  })

  it('refuses a range outside the booking window, backwards or without an opening day', () => {
    const s = createState(NOW)
    expect(code(join(s, 'lena', 'lena', THU, on(7, 0) + 29 * DAY))).toBe('BAD_RANGE')
    expect(code(join(s, 'lena', 'lena', on(4, 0), THU))).toBe('BAD_RANGE')
    expect(code(join(s, 'lena', 'lena', THU, on(9, 0)))).toBe('BAD_RANGE')
    expect(code(join(s, 'lena', 'lena', on(12, 0), on(13, 0)))).toBe('BAD_RANGE')
  })

  it('lets reception add an entry and refuses a nurse or another patient', () => {
    const { s } = fullDay()
    expect(code(join(s, 'lena', 'novak'))).toBe('OK')
    expect(code(join(s, 'lena', 'becker'))).toBe('ACCESS_DENIED')
    expect(code(join(s, 'lena', 'sofia'))).toBe('ACCESS_DENIED')
  })
})

describe('R17 delete an entry', () => {
  it('lets the patient and reception delete, and nobody else', () => {
    const { s, lena, sofia } = waiting()
    expect(code(leaveWaitlist(s, 'sofia', lena.id))).toBe('ACCESS_DENIED')
    expect(code(leaveWaitlist(s, 'haddad', lena.id))).toBe('ACCESS_DENIED')
    must(leaveWaitlist(s, 'lena', lena.id))
    must(leaveWaitlist(s, 'novak', sofia.id))
    expect(s.waitlist).toHaveLength(0)
  })

  it('passes a held slot on when the held entry is deleted', () => {
    const { s, lena } = held()
    must(leaveWaitlist(s, 'lena', lena.id))
    expect(activeHolds(s).map((h) => h.patientId)).toEqual(['sofia'])
  })
})

describe('R18 hold a released slot', () => {
  it('holds it for the earliest entry for 15 minutes with a booking number', () => {
    const { hold, s } = held()
    expect(hold.patientId).toBe('lena')
    expect(hold.bookingNo).toMatch(/^CB-\d+$/)
    expect(hold.expiresAt - s.now).toBe(15 * MINUTE)
  })

  it('shows the held slot as taken and refuses to book it', () => {
    const { s } = held()
    expect(statusAt(s, 'sofia')).toBe('taken')
    expect(code(book(s, 'sofia', { patientId: 'sofia', type: 'counselling', start: SLOT }))).toBe('SLOT_TAKEN')
  })

  it('sends it to MediDesk as held, without the patient identity', () => {
    const { s, hold } = held()
    advance(s, s.now + MINUTE)
    expect(s.mdEntries.find((e) => e.id === hold.id)?.status).toBe('held')
    expect(JSON.stringify(s.wire.at(-1)!.data)).not.toMatch(/Lena|S-204117/)
  })

  it('also holds a slot released by rescheduling', () => {
    const { s, taken } = waiting()
    must(reschedule(s, 'omar', taken.id, on(11, 10, 10)))
    expect(activeHolds(s).map((h) => h.start)).toEqual([SLOT])
  })

  it('frees the slot at once when it starts in less than 2 hours', () => {
    const { s, taken } = waiting()
    advance(s, SLOT - 90 * MINUTE)
    must(cancel(s, 'omar', taken.id))
    expect(activeHolds(s)).toHaveLength(0)
    expect(statusAt(s, 'sofia')).toBe('free')
  })

  it('frees the slot at once when no entry matches', () => {
    const { s, taken } = fullDay()
    must(cancel(s, 'omar', taken.id))
    expect(activeHolds(s)).toHaveLength(0)
    expect(statusAt(s, 'sofia')).toBe('free')
  })

  it('skips a patient who already has 2 future appointments', () => {
    const { s, taken } = waiting()
    must(book(s, 'lena', { patientId: 'lena', type: 'general', start: on(8, 10) }))
    must(book(s, 'lena', { patientId: 'lena', type: 'nurse', start: on(8, 11) }))
    must(cancel(s, 'omar', taken.id))
    expect(activeHolds(s).map((h) => h.patientId)).toEqual(['sofia'])
  })
})

describe('R19 offer e-mail', () => {
  it('sends one e-mail with only the neutral fields and an Accept link, in the patient language', () => {
    const { s, hold } = held()
    expect(s.emails).toHaveLength(1)
    const mail = s.emails[0]
    expect(mail).toMatchObject({ kind: 'offer', lang: 'de', offerToken: hold.token })
    expect(mail.to).toContain('lena@')
    expect(mail.body.split('\n').map((line) => line.split(':')[0])).toEqual(['Datum', 'Uhrzeit', 'Ort', 'Buchungsnummer'])
    expect(`${mail.subject}\n${mail.body}`).not.toMatch(/Lena|ounsel|Beratung|Lindgren/)
  })
})

describe('R20 accept the offer', () => {
  it('books the held slot with the same booking number and deletes the entry', () => {
    const { s, hold } = held()
    const appt = must(acceptOffer(s, 'lena', hold.token))
    expect(appt).toMatchObject({ patientId: 'lena', start: SLOT, bookingNo: hold.bookingNo, status: 'booked' })
    expect(s.waitlist.map((w) => w.patientId)).toEqual(['sofia'])
    expect(activeHolds(s)).toHaveLength(0)
    expect(s.reminders.some((r) => r.apptId === appt.id && r.status === 'pending')).toBe(true)
    advance(s, s.now + MINUTE)
    expect(s.mdEntries.find((e) => e.id === appt.id)).toMatchObject({ status: 'booked', patientName: 'Lena Hoffmann' })
  })

  it('refuses another person and keeps the hold', () => {
    const { s, hold } = held()
    expect(code(acceptOffer(s, 'sofia', hold.token))).toBe('NOT_YOUR_OFFER')
    expect(code(acceptOffer(s, 'novak', hold.token))).toBe('NOT_YOUR_OFFER')
    expect(activeHolds(s)).toHaveLength(1)
  })

  it('refuses when the booking would break the BR-07 limits', () => {
    const { s, hold } = held()
    must(book(s, 'lena', { patientId: 'lena', type: 'general', start: on(8, 10) }))
    must(book(s, 'lena', { patientId: 'lena', type: 'nurse', start: on(8, 11) }))
    expect(code(acceptOffer(s, 'lena', hold.token))).toBe('LIMIT_FUTURE')
    expect(activeHolds(s)).toHaveLength(1)
  })

  it('refuses after the hold has expired, and a second use', () => {
    const late = held()
    advance(late.s, late.s.now + 16 * MINUTE)
    expect(code(acceptOffer(late.s, 'lena', late.hold.token))).toBe('OFFER_EXPIRED')
    const twice = held()
    must(acceptOffer(twice.s, 'lena', twice.hold.token))
    expect(code(acceptOffer(twice.s, 'lena', twice.hold.token))).toBe('LINK_INVALID')
  })
})

describe('R21 hold expiry', () => {
  it('passes the slot to the next entry and keeps the first entry waiting', () => {
    const { s } = held()
    advance(s, s.now + 16 * MINUTE)
    expect(activeHolds(s).map((h) => h.patientId)).toEqual(['sofia'])
    expect(s.waitlist).toHaveLength(2)
  })

  it('frees the slot when no further entry exists and never offers it to the same entry again', () => {
    const { s } = held()
    advance(s, s.now + 31 * MINUTE)
    expect(activeHolds(s)).toHaveLength(0)
    expect(statusAt(s, 'omar')).toBe('free')
    const again = must(book(s, 'omar', { patientId: 'omar', type: 'counselling', start: SLOT }))
    must(cancel(s, 'omar', again.id))
    expect(activeHolds(s)).toHaveLength(0)
  })

  it('frees the slot when less than 2 hours remain at expiry', () => {
    const { s, taken } = waiting()
    advance(s, SLOT - 2 * HOUR - 5 * MINUTE)
    must(cancel(s, 'omar', taken.id))
    advance(s, s.now + 16 * MINUTE)
    expect(activeHolds(s)).toHaveLength(0)
    expect(statusAt(s, 'sofia')).toBe('free')
  })

  it('removes the held entry from MediDesk when the hold ends', () => {
    const { s, hold } = held()
    advance(s, s.now + 17 * MINUTE)
    expect(s.mdEntries.some((e) => e.id === hold.id)).toBe(false)
  })
})

describe('R26 MediDesk blocks a held slot', () => {
  it('keeps the hold and tells reception', () => {
    const { s, hold } = held()
    advance(s, s.now + MINUTE)
    mdBlock(s, 'lindgren', SLOT, 50)
    advance(s, s.now + MINUTE)
    expect(activeHolds(s).map((h) => h.id)).toEqual([hold.id])
    expect(s.alerts.map((a) => a.apptId)).toEqual([hold.id])
  })
})

describe('BR-01 and BR-10 for the waitlist', () => {
  it('shows entries only to their patient and to reception', () => {
    const { s } = waiting()
    expect(visibleWaitlist(s, 'novak')).toHaveLength(2)
    expect(visibleWaitlist(s, 'lena').map((w) => w.patientId)).toEqual(['lena'])
    for (const staff of ['haddad', 'becker', 'lindgren']) expect(visibleWaitlist(s, staff)).toEqual([])
  })

  it('shows a clinician that a slot is held, never for whom', () => {
    const { s } = held()
    expect(Object.keys(visibleHolds(s, 'lindgren')[0]).sort()).toEqual(['bookingNo', 'durationMin', 'id', 'start'])
    expect(visibleHolds(s, 'novak')[0].patientName).toBe('Lena Hoffmann')
    expect(visibleHolds(s, 'haddad')).toEqual([])
  })

  it('deletes an entry when its date range has ended', () => {
    const { s } = waiting()
    advance(s, on(11, 0))
    expect(s.waitlist).toHaveLength(0)
  })

  it('leaves MediDesk free after holds that started and ended during an outage', () => {
    const { s, taken } = waiting()
    setConnected(s, false)
    must(cancel(s, 'omar', taken.id))
    advance(s, s.now + 31 * MINUTE)
    setConnected(s, true)
    advance(s, s.now + 2 * MINUTE)
    expect(s.mdEntries.filter((e) => e.clinicianId === 'lindgren' && e.start === SLOT && e.status !== 'cancelled')).toEqual([])
  })
})

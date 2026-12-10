// One ready-made starting point per active requirement, so each can be demonstrated in a few clicks.
// The steps are also the manual test script. e2e/requirements.spec.ts clicks through the same steps.
import { book, cancel } from '../domain/booking.ts'
import { advance } from '../domain/clock.ts'
import { createState, MINUTE } from '../domain/model.ts'
import type { ApptType, State } from '../domain/model.ts'
import { mdBlock } from '../domain/sync.ts'
import { joinWaitlist } from '../domain/waitlist.ts'
import type { Page } from './context.tsx'

// The demo clock starts on Monday 7 December 2026 at 09:00.
export const DEMO_NOW = new Date(2026, 11, 7, 9, 0).getTime()
export const on = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime()

function add(s: State, patientId: string, type: ApptType, start: number, clinicianId?: string) {
  const result = book(s, 'novak', { patientId, type, start, clinicianId })
  if (!result.ok) throw new Error(`Demo data: ${result.message.en}`)
  return result.value
}

export function demoWorld(): State {
  const s = createState(DEMO_NOW)
  add(s, 'omar', 'general', on(7, 11), 'weber')
  add(s, 'lena', 'general', on(8, 10), 'haddad')
  add(s, 'sofia', 'counselling', on(11, 10, 10))
  add(s, 'omar', 'nurse', on(9, 11))
  mdBlock(s, 'haddad', on(8, 12), 60)
  advance(s, DEMO_NOW + MINUTE)
  return s
}

const empty = () => createState(DEMO_NOW)

/** Thursday's counselling calendar is full: Omar has 10:10 and MediDesk blocks the rest of the day. */
function fullWorld(): State {
  const s = empty()
  add(s, 'omar', 'counselling', on(10, 10, 10))
  mdBlock(s, 'lindgren', on(10, 8), 130)
  mdBlock(s, 'lindgren', on(10, 11), 300)
  advance(s, DEMO_NOW + MINUTE)
  return s
}

/** Sofia joined the waitlist first, Lena second. */
function waitingWorld(): State {
  const s = fullWorld()
  for (const patientId of ['sofia', 'lena']) {
    const result = joinWaitlist(s, patientId, { patientId, type: 'counselling', from: on(10, 0), to: on(10, 0) })
    if (!result.ok) throw new Error(`Demo data: ${result.message.en}`)
    advance(s, s.now + MINUTE)
  }
  return s
}

/** Omar cancelled, so his slot is held for Sofia. */
function heldWorld(): State {
  const s = waitingWorld()
  const result = cancel(s, 'omar', s.appointments[0].id)
  if (!result.ok) throw new Error(`Demo data: ${result.message.en}`)
  advance(s, s.now + MINUTE)
  return s
}

export interface Scenario {
  id: string
  feature: string
  title: string
  user?: string
  page: Page
  screens: string
  steps: string[]
  fresh?: () => State
}

export const FEATURES: Record<string, string> = {
  F1: 'Booking, rescheduling, canceling',
  F2: 'Appointment reminders',
  F3: 'Role-based data visibility',
  F5: 'MediDesk synchronisation',
  F6: 'Waitlist for released slots',
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'R01', feature: 'F1', title: 'Book within the rules', user: 'sofia', page: 'book', fresh: empty,
    screens: 'P-Book, P-Slots, P-Confirm',
    steps: [
      'Pick a day and a time, then press the green “Book …” button. You see the confirmation.',
      'Press “Book another”. Open “Request another time”. Type 22/12/2026 10:00 (15 days ahead), then 07/12/2026 09:30. Both are refused and the rule is named.',
      'Book a second appointment, then try a third: the limit of 2 refuses it.',
      'Press “Restart” below. Open “Change time” at the top and press “+1 day”. Choose Counselling and request 04/01/2027 10:10 (27 days ahead): accepted. A second counselling booking is refused.',
    ],
  },
  {
    id: 'R02', feature: 'F1', title: 'Reschedule an appointment', user: 'omar', page: 'mine',
    screens: 'P-MyAppointments, P-Reschedule',
    steps: [
      'Press “Reschedule” on an appointment. Only times of the same type are offered. Pick one and move it.',
      'The old time is released: with nobody on the waitlist it is free again at once.',
      'Use “Change time” to jump past an appointment: its Reschedule button disappears.',
    ],
  },
  {
    id: 'R03', feature: 'F1', title: 'University sign-on only', page: 'home', screens: 'P-Login',
    steps: [
      'Press “Sign in with your university account”.',
      'Choose “Max Berger (deactivated)”: access is refused.',
      'Choose any other account. ClinicBook never shows a password box.',
    ],
  },
  {
    id: 'R23', feature: 'F1', title: 'Cancel an appointment', user: 'omar', page: 'mine',
    screens: 'P-MyAppointments, P-CancelConfirm',
    steps: [
      'Press “Cancel” on an appointment and confirm. It moves to “Past and cancelled” and its time is released.',
      'Use “Change time” to jump to 09/12/2026 11:01: the buttons are gone, so an appointment cannot be cancelled after its start.',
    ],
  },
  {
    id: 'R04', feature: 'F2', title: 'Reminders 48 h and 3 h before', page: 'mail', screens: 'P-ReminderEmail',
    fresh: () => {
      const s = empty()
      add(s, 'omar', 'general', on(10, 10))
      return s
    },
    steps: [
      'Omar has an appointment on 10 December at 10:00. No e-mail has been sent yet.',
      'Press “Next event” at the top: the 48-hour reminder arrives. Press it again: the 3-hour reminder arrives.',
    ],
  },
  {
    id: 'R05', feature: 'F2', title: 'One-time confirm link', page: 'mail', screens: 'P-ReminderEmail, P-Confirmed',
    fresh: () => {
      const s = empty()
      add(s, 'sofia', 'general', on(10, 10))
      advance(s, on(8, 10, 5))
      return s
    },
    steps: [
      'In the e-mail, press “Confirm attendance”. It works without signing in and shows only date, time, location and booking number.',
      'Press “Back to the mailbox” and confirm again: the link is already used and nothing changes.',
    ],
  },
  {
    id: 'R06', feature: 'F2', title: '99% of reminders within 10 minutes', page: 'sendlog', screens: 'P-SendLog',
    steps: [
      'Press “Run 1,000 reminder load test”: it shows PASS.',
      'Tick “Degrade mail server” and run it again: it shows FAIL.',
    ],
  },
  {
    id: 'R24', feature: 'F2', title: 'Reminders follow a change', user: 'omar', page: 'mine', screens: 'P-ReminderEmail',
    fresh: () => {
      const s = empty()
      add(s, 'omar', 'general', on(10, 10))
      return s
    },
    steps: [
      'Press “Reschedule”, pick another time and move the appointment.',
      'Open Behind the scenes → Reminder send log: the old pair is withdrawn and a new pair is waiting.',
      'Press “Back to ClinicBook” and cancel the appointment: the new pair is withdrawn too and no e-mail follows.',
    ],
  },
  {
    id: 'R25', feature: 'F2', title: 'Cancel link needs a login', page: 'mail', screens: 'P-ReminderEmail, P-Login, P-CancelConfirm',
    fresh: () => {
      const s = empty()
      add(s, 'sofia', 'general', on(10, 10))
      advance(s, on(8, 10, 5))
      return s
    },
    steps: [
      'In the 48-hour e-mail, press “Cancel”. The University sign-on opens first.',
      'Choose Sofia Rossi. The cancellation question appears. Confirm it.',
    ],
  },
  {
    id: 'R07', feature: 'F3', title: 'Who sees and does what', page: 'roles',
    screens: 'P-RoleSwitcher, P-Schedule, P-AccessDenied',
    steps: [
      'Under “Send a forbidden request”, press each button: every one shows “Access denied”.',
      'Under “Open ClinicBook as”, pick Jana Novak: reception sees every appointment, with contact details.',
      'Use Behind the scenes → Roles and access to switch accounts. Dr. Haddad sees only their own. Nurse Becker sees own nurse appointments and the paired physician and has no buttons. Ms. Lindgren sees counselling.',
      'Open ClinicBook as Sofia Rossi, press “Book appointment”, choose Nurse appointment and 9 December: 11:00 is someone else’s, and you only see it crossed out.',
    ],
  },
  {
    id: 'R08', feature: 'F3', title: 'Encrypted bookings and waitlist', page: 'encryption', screens: 'P-EncryptionStatus',
    fresh: waitingWorld,
    steps: [
      'The green PASS means no sensitive value of a booking or waitlist entry is readable in the stored data. The “Control” line shows the same scan does find them in unencrypted data.',
      'Press “Decrypt with key” on a row to compare. This is a grading tool, not a user feature.',
    ],
  },
  {
    id: 'R09', feature: 'F3', title: 'Neutral messages', page: 'mail', screens: 'P-ReminderEmail, P-Confirmed, P-OfferEmail',
    fresh: () => {
      const s = waitingWorld()
      advance(s, on(8, 10, 15))
      return s
    },
    steps: [
      'Omar has a counselling session. Read the 48-hour e-mail, then press “Confirm attendance” and read the page.',
      'Press “Back to ClinicBook”, sign in as Omar Hassan and cancel the counselling appointment.',
      'Open Behind the scenes → Mail server: the waitlist offer has arrived.',
      'No message or page names the patient, the type or the clinician.',
    ],
  },
  {
    id: 'R13', feature: 'F5', title: 'Changes cross within 60 seconds', user: 'novak', page: 'medidesk', screens: 'P-Sync',
    steps: [
      'Press “Block next free time” (a change made in MediDesk), then “+1 min” at the top. The exchange log shows it reached ClinicBook within 60 seconds.',
      'Other direction: press “Back to ClinicBook”, cancel an appointment, press “+1 min”, then open Behind the scenes → MediDesk and check the log.',
      'No message in the exchange log contains contact details or waitlist entries.',
    ],
  },
  {
    id: 'R14', feature: 'F5', title: 'MediDesk wins on a free slot', user: 'novak', page: 'medidesk', screens: 'P-Conflict',
    steps: [
      'Press “Create a mismatch”: ClinicBook now lists a blocked time that MediDesk does not have.',
      'Press “Run sync check”: it disappears, because the slot was neither booked nor held and MediDesk wins.',
    ],
  },
  {
    id: 'R15', feature: 'F5', title: 'Retry and error', user: 'novak', page: 'medidesk', screens: 'P-SyncError',
    steps: [
      'Press “Disconnect MediDesk”, then “Block next free time”.',
      'Press “+1 min” four times. After the 3rd failed retry a red error appears for reception. ClinicBook keeps retrying.',
    ],
  },
  {
    id: 'R26', feature: 'F5', title: 'Booked or held slots are kept', user: 'novak', page: 'medidesk', screens: 'P-Conflict',
    fresh: () => {
      const s = heldWorld()
      add(s, 'omar', 'general', on(8, 10), 'weber')
      advance(s, s.now + MINUTE)
      return s
    },
    steps: [
      'Press “Block a booked slot in MediDesk”, then “+1 min”. The booking stays and reception gets a yellow alert.',
      'Press “Block a held slot in MediDesk”, then “+1 min”. The hold stays and reception gets a second alert.',
    ],
  },
  {
    id: 'R27', feature: 'F5', title: 'Recovery replays in order', user: 'novak', page: 'medidesk', screens: 'P-SyncError',
    steps: [
      'Press “Disconnect MediDesk”, then “Block next free time” twice.',
      'Press “+1 min” four times: the red error appears.',
      'Press “Reconnect MediDesk”, then “+1 min”. The error disappears and the exchange log lists the waiting changes in the order they were made.',
    ],
  },
  {
    id: 'R16', feature: 'F6', title: 'Join the waitlist', user: 'sofia', page: 'waitlist', screens: 'P-WaitlistJoin',
    fresh: fullWorld,
    steps: [
      'Choose Counselling, and Thursday 10 December for From and To. Press “Join waitlist”: accepted, because every time that day is taken.',
      'Change From and To to Wednesday 9 December and press it again: refused, and the free times are listed instead.',
      'Join for 10 December twice more, then a fourth time: refused by the limit of 3 entries.',
      'Sign out, sign in as Jana Novak and open “Waitlist”: reception can add an entry for any patient.',
    ],
  },
  {
    id: 'R17', feature: 'F6', title: 'Leave the waitlist', user: 'sofia', page: 'waitlist', screens: 'P-WaitlistJoin',
    fresh: waitingWorld,
    steps: [
      'Press “Leave waitlist”: the entry disappears.',
      'Sign out, sign in as Jana Novak, open “Waitlist” and delete Lena’s entry for them.',
    ],
  },
  {
    id: 'R18', feature: 'F6', title: 'Hold a released slot', user: 'omar', page: 'mine', screens: 'P-SlotRelease, P-Sync',
    fresh: waitingWorld,
    steps: [
      'Cancel the counselling appointment on 10 December.',
      'Open Behind the scenes → Slot release: the time is held for Sofia, who joined first.',
      'Press “+1 min”, then Behind the scenes → MediDesk and choose Ms. Eva Lindgren: the time shows as held.',
      'Press “Restart”, jump to 10/12/2026 08:40 (90 minutes before) and cancel again: the time is free at once.',
    ],
  },
  {
    id: 'R19', feature: 'F6', title: 'Offer e-mail', page: 'mail', screens: 'P-OfferEmail', fresh: heldWorld,
    steps: [
      'The offer to Sofia holds only date, time, UHC location, booking number and an “Accept” link.',
      'It is written in the language Sofia chose.',
    ],
  },
  {
    id: 'R20', feature: 'F6', title: 'Accept an offer', page: 'mail', screens: 'P-AcceptOffer, P-Login, P-Confirm',
    fresh: heldWorld,
    steps: [
      'Press “Accept” and sign in as Omar Hassan: refused, the offer belongs to another account.',
      'Open Behind the scenes → Mail server, press “Accept” and sign in as Sofia Rossi: the appointment is booked and the entry is deleted.',
      'Press “Accept” in the same e-mail again: the link is no longer valid.',
    ],
  },
  {
    id: 'R21', feature: 'F6', title: 'An offer expires', page: 'release', screens: 'P-SimulateTime, P-SlotRelease',
    fresh: heldWorld,
    steps: [
      'The slot is held for Sofia. Open “Change time” and press “+15 min”: the hold ends and the slot is held for Lena.',
      'Press “+15 min” again: nobody else is waiting, so the slot is free for everyone.',
      'Sofia stays on the waitlist, but this slot is not offered to Sofia again.',
    ],
  },
]

/** Builds the scenario's data and lets the first synchronisation finish, so "Next event" means the demo's next event. */
export function worldFor(scenario: Scenario): State {
  const world = (scenario.fresh ?? demoWorld)()
  advance(world, Math.max(world.now, DEMO_NOW + MINUTE))
  return world
}

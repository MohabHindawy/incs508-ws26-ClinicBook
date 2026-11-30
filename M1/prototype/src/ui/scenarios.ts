// One ready-made starting point per requirement, so each can be demonstrated in a few clicks.
// The steps are also the manual test script. e2e/requirements.spec.ts clicks through the same steps.
import { book } from '../domain/booking.ts'
import { advance } from '../domain/clock.ts'
import { createState, MINUTE } from '../domain/model.ts'
import type { ApptType, State } from '../domain/model.ts'
import { mdBlock } from '../domain/sync.ts'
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

const empty = () => createState(DEMO_NOW)

export const FEATURES: Record<string, string> = {
  F1: 'Booking, rescheduling, canceling',
  F2: 'Appointment reminders',
  F3: 'Role-based data visibility',
  F4: 'No-show and late cancellation',
  F5: 'MediDesk synchronisation',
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
    id: 'R02', feature: 'F1', title: 'Reschedule or cancel', user: 'omar', page: 'mine',
    screens: 'P-MyAppointments, P-Reschedule, P-CancelConfirm',
    steps: [
      'Press “Reschedule” on an appointment. Only times of the same type are offered. Pick one and move it.',
      'Press “Cancel” and confirm. The appointment moves to “Past and cancelled” and its time is free again.',
      'Use “Change time” to jump past an appointment: its Reschedule and Cancel buttons disappear.',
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
    id: 'R04', feature: 'F2', title: 'Reminders 48 h and 3 h before', page: 'mail', screens: 'P-ReminderEmail',
    fresh: () => {
      const s = empty()
      add(s, 'omar', 'general', on(10, 10))
      return s
    },
    steps: [
      'Omar has an appointment on 10 December at 10:00. No e-mail has been sent yet.',
      'Press “Next event” at the top: the 48-hour reminder arrives. Press it again: the 3-hour reminder arrives.',
      'Withdrawal: press “Restart”, then “Back to ClinicBook”, sign in as Omar and reschedule. Behind the scenes → Reminder send log shows the old pair as withdrawn.',
    ],
  },
  {
    id: 'R05', feature: 'F2', title: 'Confirm and cancel links', page: 'mail', screens: 'P-ReminderEmail, P-Confirmed',
    fresh: () => {
      const s = empty()
      add(s, 'sofia', 'general', on(10, 10))
      advance(s, on(8, 10, 5))
      return s
    },
    steps: [
      'In the e-mail, press “Confirm attendance”. It works without signing in and shows only date, time, location and booking number.',
      'Press “Back to the mailbox” and confirm again: the link is already used and nothing changes.',
      'Go back to the mailbox and press “Cancel” in the e-mail. You must sign in first (choose Sofia Rossi), then confirm the cancellation.',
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
    id: 'R08', feature: 'F3', title: 'Encrypted booking records', page: 'encryption', screens: 'P-EncryptionStatus',
    steps: [
      'The green PASS means no sensitive value is readable in the stored data. The “Control” line shows the same scan does find them in unencrypted data.',
      'Press “Decrypt with key” on a row to compare. This is a grading tool, not a user feature.',
    ],
  },
  {
    id: 'R09', feature: 'F3', title: 'Neutral messages', page: 'mail', screens: 'P-ReminderEmail, P-Confirmed, P-WarningEmail',
    fresh: () => {
      const s = empty()
      add(s, 'sofia', 'counselling', on(10, 10, 10))
      advance(s, on(8, 11))
      return s
    },
    steps: [
      'This booking is a counselling session. Read the 48-hour e-mail, then press “Confirm attendance” and read the page.',
      'Press “Back to the mailbox”, then “Next event” for the 3-hour reminder.',
      'Use “Change time” to jump to 10/12/2026 10:31. The no-show warning arrives.',
      'None of them names the patient, the type or the clinician.',
    ],
  },
  {
    id: 'R10', feature: 'F4', title: 'No-show and late cancellation', user: 'novak', page: 'schedule',
    screens: 'P-SimulateTime, P-MyAppointments, P-Schedule',
    steps: [
      'Omar is due today at 11:00. Use “Change time” to jump to 07/12/2026 11:21 without marking arrival: the row turns to “No-show”.',
      'Late cancellation: sign out and sign in as Lena Hoffmann (German). Jump to 08/12/2026 08:00 and cancel the 10:00 appointment. “Mein Verlauf” lists it as late.',
      'Cancellations made by reception are never recorded as late.',
    ],
  },
  {
    id: 'R11', feature: 'F4', title: 'Correct a no-show the same day', user: 'novak', page: 'schedule',
    screens: 'P-MarkArrival, P-MyHistory',
    fresh: () => {
      const s = demoWorld()
      advance(s, on(7, 11, 30))
      return s
    },
    steps: [
      'Omar has a no-show today. Press “Mark arrival”: the no-show is removed. The warning stays under Behind the scenes → Mail server.',
      'Press “Restart”, jump to 08/12/2026 00:00 and press “Mark arrival”: refused, the correction time has expired.',
    ],
  },
  {
    id: 'R12', feature: 'F4', title: 'Warning only for a no-show', page: 'mail', screens: 'P-WarningEmail',
    fresh: () => {
      const s = demoWorld()
      advance(s, on(7, 11, 21))
      return s
    },
    steps: [
      'Omar’s missed appointment produced one “Missed appointment” e-mail.',
      'Press “Back to ClinicBook” and sign in as Lena Hoffmann. Jump to 08/12/2026 08:00 and cancel the 10:00 appointment (a late cancellation). The mail server still has only one warning.',
    ],
  },
  {
    id: 'R13', feature: 'F5', title: 'Changes cross within 60 seconds', user: 'novak', page: 'medidesk', screens: 'P-Sync',
    steps: [
      'Press “Block next free time” (a change made in MediDesk), then “+1 min” at the top. The exchange log shows it reached ClinicBook within 60 seconds.',
      'Other direction: press “Back to ClinicBook”, cancel an appointment, press “+1 min”, then open Behind the scenes → MediDesk and check the log.',
      'No message in the exchange log contains contact details or attendance data.',
    ],
  },
  {
    id: 'R14', feature: 'F5', title: 'MediDesk wins on availability', user: 'novak', page: 'medidesk', screens: 'P-Conflict',
    steps: [
      'Press “Create a mismatch”: ClinicBook now lists a blocked time that MediDesk does not have. Press “Run sync check”: it disappears, because MediDesk wins.',
      'Press “Block a booked slot in MediDesk”, then “+1 min”. The booking stays and reception gets a yellow alert.',
    ],
  },
  {
    id: 'R15', feature: 'F5', title: 'Retry, error and replay', user: 'novak', page: 'medidesk', screens: 'P-SyncError',
    steps: [
      'Press “Disconnect MediDesk”, then “Block next free time”.',
      'Press “+1 min” four times. After the 3rd failed retry a red error appears for reception.',
      'Press “Reconnect MediDesk”, then “+1 min”. The error disappears and the waiting change arrives.',
    ],
  },
]

/** Builds the scenario's data and lets the first synchronisation finish, so "Next event" means the demo's next event. */
export function worldFor(scenario: Scenario): State {
  const world = (scenario.fresh ?? demoWorld)()
  advance(world, Math.max(world.now, DEMO_NOW + MINUTE))
  return world
}

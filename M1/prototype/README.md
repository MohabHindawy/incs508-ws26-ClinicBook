# ClinicBook Prototype

A clickable prototype of ClinicBook for SRS requirements **R01–R15** (features F1–F5).
It runs entirely in the browser. The University sign-on, the mail server, MediDesk and the clock are **simulated**.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
cd M1/prototype
npm install
npm run dev
```

Open the address that Vite prints (normally <http://localhost:5173>).

Other commands:

```bash
npm test           # business-rule tests based on SRS 6.1
npm run test:e2e   # clicks through R01 to R15 in a real browser
npm run build      # type check and production build
```

`test:e2e` uses the installed Microsoft Edge on Windows. On macOS or Linux, run
`npx playwright install chromium` once first.

## Demonstrate it

The screen has two parts:

- **ClinicBook** itself, which shows only what a patient or staff member would use.
- **The dark demo bar** at the top, which is for demonstrating and grading. It has three groups:
  *Requirement tests*, *Demo clock* and *Inspect*.

1. In the demo bar, open **Test a requirement…** and choose R01 to R15. It loads fresh data,
   opens the right page and shows numbered steps on the left. **Restart** reloads that data.
2. **Demo time** is a simulated clock (`P-SimulateTime`). It moves only when you press **+1 min**,
   **Next event**, or use **Change time**. It starts on **Monday 7 December 2026, 09:00**.
3. **Behind the scenes** opens the simulated mail server, MediDesk, the reminder send log,
   roles and access, and encryption. These pages have a purple header and a **Back to ClinicBook** button.
4. The small grey labels, such as `P-Schedule · R07`, are the prototype IDs from SRS 6.1.
5. **Reset** restores the starting data. Reloading the page does the same.
6. Dates are day, month, year. Type them as `DD/MM/YYYY HH:MM` with a 24-hour time, for example `22/12/2026 10:00`.
7. Pop-up messages close by themselves after 8 seconds. The red synchronisation error (R15) and the
   yellow conflict alert (R14) are not pop-ups: they stay until they are resolved or dismissed.
8. ClinicBook is in English and German, as SRS 4.1.1 requires. It starts in English. German appears only
   after pressing **DE** or signing in as Lena Hoffmann, and **EN** switches back.

### Demo accounts

No passwords exist (R03). You pick an account on the simulated University sign-on page.

| Account | Role | Notes |
| --- | --- | --- |
| Lena Hoffmann | Patient (student) | German |
| Omar Hassan | Patient (employee) | English |
| Sofia Rossi | Patient (student) | English |
| Max Berger | Patient | Deactivated account, access is refused |
| Jana Novak | Receptionist | |
| Dr. Samir Haddad | General physician | |
| Dr. Anna Weber | General physician | Added to show "own appointments only" |
| Nurse Tom Becker | Nurse | Paired with Dr. Haddad |
| Ms. Eva Lindgren | Psychologist | |

All patient data is fictional.

## Traceability

| Requirement | Prototype IDs (SRS 6.1) | Where in the app | Main code in `src/` |
| --- | --- | --- | --- |
| R01 | P-Book, P-Slots, P-Confirm | Book appointment | `domain/booking.ts` `book` |
| R02 | P-MyAppointments, P-Reschedule, P-CancelConfirm | My appointments, Schedule | `domain/booking.ts` `reschedule`, `cancel` |
| R03 | P-Login | Sign in | `domain/booking.ts` `signIn`, `ui/PatientScreens.tsx` `SsoDialog` |
| R04 | P-ReminderEmail | Mail server | `domain/messages.ts` `scheduleReminders` |
| R05 | P-ReminderEmail, P-Confirmed | Mail server | `domain/messages.ts` `confirmAttendance`, `openCancelLink` |
| R06 | P-SendLog | Send log | `domain/messages.ts` `deliveryCompliance` |
| R07 | P-RoleSwitcher, P-Schedule, P-AccessDenied | Behind the scenes → Roles and access, Schedule | `domain/access.ts` |
| R08 | P-EncryptionStatus | Encryption | `domain/vault.ts` |
| R09 | P-ReminderEmail, P-Confirmed, P-WarningEmail | Mail server | `domain/messages.ts` `template` |
| R10 | P-SimulateTime, P-MyAppointments, P-Schedule | Demo bar, My appointments, Schedule | `domain/clock.ts`, `domain/booking.ts` |
| R11 | P-MarkArrival, P-MyHistory | Schedule, My history | `domain/booking.ts` `markArrival` |
| R12 | P-WarningEmail | Mail server | `domain/clock.ts` `recordNoShow` |
| R13 | P-Sync | MediDesk | `domain/sync.ts` |
| R14 | P-Conflict | MediDesk, reception banner | `domain/sync.ts` `reconcile`, `alertConflicts` |
| R15 | P-SyncError | MediDesk, reception banner | `domain/sync.ts` `attemptSync` |

Every requirement has rule tests in `src/domain/acceptance.test.ts`, grouped by requirement ID.
R01 to R15 also each have a click-through test in `e2e/requirements.spec.ts`.
The business-rule values from SRS 5.5 are in `src/domain/model.ts`, and the BR-01 and BR-02
matrices are in `src/domain/access.ts`.

## Known limitation

If reception marks an arrival **before** the start time, the clinician still sees Reschedule and Cancel
on that appointment. Using them answers "no longer active", which hints at attendance information
that BR-01 does not give clinicians. The SRS does not say how early an arrival can be marked.

## What is simulated

| Item | In this prototype | Limit |
| --- | --- | --- |
| University single sign-on | Account picker | No real authentication |
| Server | The service functions in `src/domain` run in the browser and check BR-02 on every call | Not a security boundary |
| E-mail | An on-screen mailbox | Nothing is sent |
| R06 delivery rate | Simulated delays and a 1,000 message load test | Shows the measurement, does not prove a real mail server meets it |
| R08 encryption | Real AES-256-GCM (Web Crypto) on the records written to browser storage | The app's working memory is not encrypted. Transport (TLS) is not demonstrated. Algorithms and keys are open (TBD-01) |
| MediDesk | A second data store with its own calendar, delay and on/off switch | Real interface is open (TBD-04) |
| Data | Kept in memory | A reload resets the demo |

## Decisions the prototype had to make

The SRS does not settle these points. They are prototype choices, not requirements.

| Point | Choice |
| --- | --- |
| Counselling slot times (BR-07 gives only the last start, 15:10) | Hourly: 08:10, 09:10, … 15:10 |
| "N days ahead" | N × 24 hours from now |
| Which physician gets a booking | The patient picks only a time; the first free physician is assigned, so no one else's calendar is exposed |
| Earliest arrival marking | From the start of the appointment day |
| Clinician rescheduling | Only within that clinician's own calendar |
| Same appointment changed in both systems before a sync | A cancellation from either side stands. Otherwise the MediDesk time wins. Reception is alerted |
| MediDesk change made before a no-show but delivered after it | The change applies, the no-show is removed and reception is alerted |
| Overlapping bookings after a sync | Both are kept and reception is alerted (SRS 5.2, R14) |
| Arrival marked before the start | The appointment still counts toward the per-patient limit until its start time |
| Open point TBD-05 | Patient name and university ID are sent to MediDesk, as BR-09 lists them |
| Open point TBD-06 | A booked slot that MediDesk blocks keeps its booking and alerts reception, as R14 proposes |
| Location text | "University Health Center (UHC), Berlin" |

## Technology

React 19, TypeScript, Vite, Vitest and Playwright. No backend and no external services.

Fonts ([Fredoka](https://fontsource.org/fonts/fredoka) and
[Plus Jakarta Sans](https://fontsource.org/fonts/plus-jakarta-sans), SIL Open Font License) and icons
([Lucide](https://lucide.dev), ISC License) are installed with the app, so no connection is needed
while it runs. The ClinicBook logo is drawn in `src/ui/brand.tsx`. Its cross is teal on purpose,
because a red cross on white is a protected emblem.

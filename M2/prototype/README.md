# ClinicBook Prototype

A clickable prototype of ClinicBook for the **Iteration 2** SRS: the 23 active requirements
**R01–R09, R13–R21 and R23–R27** (features F1, F2, F3, F5 and F6).
It runs entirely in the browser. The University sign-on, the mail server, MediDesk and the clock are **simulated**.

## Changes since Iteration 1

| SRS change | In the prototype |
| --- | --- |
| New feature F6, waitlist (R16–R21) | Waitlist page, 15-minute holds, offer e-mail, Accept link and the *Slot release* view |
| New requirements R23–R27 | Cancelling (R23), reminder withdrawal (R24), cancel link (R25), kept bookings and holds (R26), replay after an outage (R27) |
| Modified R02–R05, R08, R09, R14, R15 | Behaviour, screens, tests and demo steps follow the new wording |
| Removed feature F4 (R10–R12, BR-03 to BR-06) | No-show and late-cancellation records, arrival marking, history page, warnings and their e-mail are gone |
| BR-09 booking status | MediDesk now receives *booked*, *confirmed* or *held* |

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
cd M2/prototype
npm install
npm run dev
```

Open the address that Vite prints (normally <http://localhost:5173>).

Other commands:

```bash
npm test           # business-rule tests based on SRS 6
npm run test:e2e   # clicks through every active requirement in a real browser
npm run build      # type check and production build
```

`test:e2e` uses the installed Microsoft Edge on Windows. On macOS or Linux, run
`npx playwright install chromium` once first.

## Demonstrate it

The screen has two parts:

- **ClinicBook** itself, which shows only what a patient or staff member would use.
- **The dark demo bar** at the top, which is for demonstrating and grading. It has three groups:
  *Requirement tests*, *Demo clock* and *Inspect*.

1. In the demo bar, open **Test a requirement…** and choose a requirement. It loads fresh data,
   opens the right page and shows numbered steps on the left. **Restart** reloads that data.
2. **Demo time** is a simulated clock (`P-SimulateTime`). It moves only when you press **+1 min**,
   **Next event**, or use **Change time**. It starts on **Monday 7 December 2026, 09:00**.
3. **Behind the scenes** opens the simulated mail server, MediDesk, the slot release view,
   the reminder send log, roles and access, and encryption. These pages have a purple header and a **Back to ClinicBook** button.
4. The small grey labels, such as `P-Schedule · R07`, are the prototype IDs from SRS 6.
5. **Reset** restores the starting data. Reloading the page does the same.
6. Dates are day, month, year. Type them as `DD/MM/YYYY HH:MM` with a 24-hour time, for example `22/12/2026 10:00`.
7. Pop-up messages close by themselves after 8 seconds. The red synchronisation error (R15) and the
   yellow conflict alert (R26) are not pop-ups: they stay until they are resolved or dismissed.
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

| Requirement | Prototype IDs (SRS 6) | Where in the app | Main code in `src/` |
| --- | --- | --- | --- |
| R01 | P-Book, P-Slots, P-Confirm | Book appointment | `domain/booking.ts` `book` |
| R02 | P-MyAppointments, P-Reschedule, P-CancelConfirm | My appointments, Schedule | `domain/booking.ts` `reschedule` |
| R03 | P-Login | Sign in | `domain/booking.ts` `signIn`, `ui/PatientScreens.tsx` `SsoDialog` |
| R04 | P-ReminderEmail | Mail server | `domain/messages.ts` `scheduleReminders` |
| R05 | P-ReminderEmail, P-Confirmed | Mail server | `domain/messages.ts` `confirmAttendance` |
| R06 | P-SendLog | Reminder send log | `domain/messages.ts` `deliveryCompliance` |
| R07 | P-RoleSwitcher, P-Schedule, P-AccessDenied | Roles and access, Schedule | `domain/access.ts` |
| R08 | P-EncryptionStatus | Encryption | `domain/vault.ts` |
| R09 | P-ReminderEmail, P-Confirmed, P-OfferEmail | Mail server | `domain/messages.ts` `template` |
| R13 | P-Sync | MediDesk | `domain/sync.ts` |
| R14 | P-Conflict | MediDesk | `domain/sync.ts` `reconcile` |
| R15 | P-SyncError | MediDesk, reception banner | `domain/sync.ts` `attemptSync` |
| R16 | P-WaitlistJoin | Waitlist | `domain/waitlist.ts` `joinWaitlist` |
| R17 | P-WaitlistJoin | Waitlist | `domain/waitlist.ts` `leaveWaitlist` |
| R18 | P-SlotRelease, P-Sync | Slot release, MediDesk, Schedule | `domain/waitlist.ts` `releaseSlot` |
| R19 | P-OfferEmail | Mail server | `domain/waitlist.ts` `releaseSlot`, `domain/messages.ts` `sendOffer` |
| R20 | P-AcceptOffer, P-Login, P-Confirm | Accept link in the offer e-mail | `domain/waitlist.ts` `acceptOffer` |
| R21 | P-SimulateTime, P-SlotRelease | Demo clock, Slot release | `domain/waitlist.ts` `expireHold`, `domain/clock.ts` |
| R23 | P-MyAppointments, P-CancelConfirm | My appointments, Schedule | `domain/booking.ts` `cancel` |
| R24 | P-ReminderEmail | Reminder send log, Mail server | `domain/messages.ts` `withdrawReminders` |
| R25 | P-ReminderEmail, P-Login, P-CancelConfirm | Cancel link in the 48-hour e-mail | `domain/messages.ts` `openCancelLink` |
| R26 | P-Conflict | MediDesk, reception banner | `domain/sync.ts` `alertConflicts` |
| R27 | P-SyncError | MediDesk, reception banner | `domain/sync.ts` `attemptSync` |

R22 is not used in the SRS.

Rule tests are in `src/domain/acceptance.test.ts` and `src/domain/waitlist.test.ts`, grouped by requirement ID.
Each active requirement also has a click-through test in `e2e/requirements.spec.ts`.
The business-rule values from SRS 5.5 are in `src/domain/model.ts`, and the BR-01 and BR-02
matrices are in `src/domain/access.ts`.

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
| Clinician rescheduling | Only within that clinician's own calendar |
| Same appointment changed in both systems before a sync | A cancellation from either side stands. Otherwise the MediDesk time wins. Reception is alerted. A confirmation alone does not count as a change |
| Overlapping bookings after a sync | Both are kept and reception is alerted (R26) |
| Which releases start the waitlist | Only cancelling (R23) and rescheduling (R02), as R18 names them. A cancellation made in MediDesk frees the slot |
| Dates of a waitlist entry | Whole days inside the BR-07 window of the type, with at least one opening day |
| Both R16 conditions unmet | Both are named in one message |
| Holds and the BR-07 limit | A hold does not count. The limit is checked when the hold is placed and again on acceptance |
| Patient with an active offer | The same entry is not offered a second slot until the first offer ends |
| Deleting an entry that holds a slot | The slot goes to the next entry, as after an expiry |
| What MediDesk receives for a held slot | Time, type, clinician, booking number and status *held*, without patient identity, because waitlist entries never cross (BR-09) |
| Who sees a held slot | Reception sees patient, type and expiry. Clinicians see only that the time is held |
| Offer e-mail subject | "Appointment offer" or "Terminangebot". The body holds only the BR-08 fields |
| Open point TBD-05 | Patient name and university ID are sent to MediDesk, as BR-09 lists them |
| Open point TBD-06 | A booked or held slot that MediDesk blocks is kept and reception is alerted, as R26 states |
| Open point TBD-12 | The assumed values are used: 3 entries, 15-minute hold, 2-hour lead. An entry is deleted when its dates have passed |
| Location text | "University Health Center (UHC), Berlin" |

## Technology

React 19, TypeScript, Vite, Vitest and Playwright. No backend and no external services.

Fonts ([Fredoka](https://fontsource.org/fonts/fredoka) and
[Plus Jakarta Sans](https://fontsource.org/fonts/plus-jakarta-sans), SIL Open Font License) and icons
([Lucide](https://lucide.dev), ISC License) are installed with the app, so no connection is needed
while it runs. The ClinicBook logo is drawn in `src/ui/brand.tsx`. Its cross is teal on purpose,
because a red cross on white is a protected emblem.

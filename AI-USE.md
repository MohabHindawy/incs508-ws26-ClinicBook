Complete log of AI usage, particularly for prototype development.

## Entry 1: Prototype development

| Field | Detail |
| --- | --- |
| Date | 2026-11-28 |
| Tool | Claude Code (model: Claude Sonnet 5.5) |
| Team member | Yassin Ahmed (16002450, `yassinyahya`) |
| Files | `M1/prototype/` |

### Requests (summarised)

1. Retrieve the latest version of the SRS from the repository and build a prototype that demonstrates all five features and requirements R01 to R15, following the SRS.
2. Use the available development tools to reach the best possible quality, and report anything missing from the SRS that the prototype needs.

### Purpose and output

- A React, TypeScript and Vite prototype with simulated University sign-on, mail server, MediDesk and clock.
- Business logic for booking, reminders, role-based visibility, no-show handling and synchronisation, based on SRS sections 4 and 5.5.
- Screens carrying the prototype IDs listed in SRS 6.1, and a requirement guide with a ready-made demo scenario for each requirement.
- Acceptance tests based on the verification tests in SRS 6.1.
- A prototype README with run instructions, traceability, simulated parts and implementation decisions.

### How the output was verified, tested and modified

**Checks run by the AI tool**

- 68 automated tests pass (`npm test`). The first test run failed because the code did not exist yet. Tests for logic defects found later were seen to fail before the fix, apart from two added for behaviour that was already correct.
- The TypeScript type check and the production build succeed (`npm run build`).
- A scripted walkthrough in a browser exercised the demo scenarios for R01 to R15. The final run showed all 21 prototype IDs, no console errors and no horizontal scrolling. A phone-width layout was also checked.
- A second AI agent reviewed the code against the SRS.

**Modifications made after those checks**

- Demo scenarios changed to English-speaking patients; steps for R01, R04, R08 and R09 corrected.
- Fixed a React markup warning and the free slots offered to a rescheduling physician.
- Fixed the review findings: MediDesk and ClinicBook diverging when both changed the same appointment, an unreported double booking, no-show retention, the per-patient limit after early arrival marking, reuse of an old confirmation link, the send time shown in the log, untranslated text on the confirmation page, and the wording of the encryption evidence.

**Redesign of the interface (2026-11-28)**

Request: the interface was cluttered and hard to use; improve it, run the tests again, and explain how to test it.

- Separated ClinicBook from the demonstration tools: one demo bar, test steps shown only on request, and clearly marked pages for the simulated systems.
- Reschedule and cancel now open as dialogs and result messages stay visible. Simplified the booking calendar, appointment list and schedule table.
- Added browser tests with Playwright: one for each of R01 to R15 and four usability checks (19 in total). All pass, as do the 68 rule tests, the type check and the build.
- The browser tests found a missing page icon (console error) and a test step for R07 that could not be performed. Both were fixed.
- A script made 2,627 random clicks across the 15 scenarios with no crash, console error or blank page.
- Screenshots of the main screens were inspected, and the layout problems found were fixed. A design checker reported no findings.

**Visual design and usability (2026-11-28)**

Request: give the ClinicBook logo more character with a medical element and a distinctive font, organise the buttons into clear sections, and apply good UI and UX practice.

- Added a logo (a medical cross with a heartbeat line ending in a tick), bundled fonts and one icon set.
- Introduced a consistent button hierarchy: one main action per section, secondary actions outlined, and cancelling styled apart.
- Grouped the screens into sections: three numbered booking steps, appointment cards with their own action bar, a schedule block for each day, and titled panels on the simulation pages.
- Added opening hours and appointment types, taken from BR-07, to the start page.
- Added four browser tests (logo and font, language switch, booking steps, phone tap-target size). They failed before the work and pass after it.
- Results: 68 rule tests and 23 browser tests pass, including three repeated runs; 2,560 random clicks showed no error; a design checker reported no findings; screenshots were inspected and layout faults fixed.

**Messages and date format (2026-11-28)**

Request: close pop-up messages after 8 seconds and show dates as day, month, year, giving the SRS priority wherever a request conflicts with it. German was kept because SRS 4.1.1, R04 and 2.6 require it.

- Pop-up messages now close after 8 seconds. The R15 synchronisation error stays until synchronisation succeeds, as the requirement states.
- Replaced the browser's date boxes, which follow the computer's region setting, with `DD/MM/YYYY HH:MM` boxes that reject impossible dates. The date in the MediDesk exchange is now day first.
- Added three rule tests for date entry and five browser tests. The tests for the new behaviour failed before the work and pass after it.
- Results: 71 rule tests pass; 28 browser tests pass in three repeated runs; 2,560 random clicks showed no error.

## Entry 2: Iteration 2 prototype

| Field | Detail |
| --- | --- |
| Date | 2026-12-10 |
| Tool | Claude Code (model: Claude Sonnet 5.5) |
| Team member | Yassin Ahmed (16002450, `yassinyahya`) |
| Files | `M2/prototype/` |

The AI tool did not write or edit the SRS and did not choose its change tags.

### Request (summarised)

Update the prototype to the team's Iteration 2 SRS.

### Purpose and output

- Moved the prototype from `M1/prototype/` to `M2/prototype/`.
- Added the waitlist feature (R16 to R21): joining and leaving, holds on released slots, the offer e-mail, acceptance after sign-on, expiry, and a view of released slots.
- Added R23 to R27 and updated the behaviour of the modified requirements.
- Removed the attendance-history feature (R10 to R12) with its screens, rules, e-mail and tests.
- Updated the demo scenarios, tests and prototype README, including the implementation decisions the SRS leaves open.

### How the output was verified, tested and modified

**Checks run by the AI tool**

- Before any change, the Iteration 1 prototype passed 71 rule tests and its build.
- The new rule tests were written first and failed because the waitlist code did not exist.
- 86 rule tests pass (`npm test`).
- 36 browser tests pass (`npm run test:e2e`): one for each of the 23 active requirements and 13 usability and layout checks.
- The TypeScript type check and the production build succeed (`npm run build`).
- The waitlist page (desktop and phone width), the slot release view, both offer e-mails, German acceptance and the reception schedule were inspected in a browser with no console errors.

**Modifications made after those checks**

- Added spacing above the headings of the waitlist and slot release pages.

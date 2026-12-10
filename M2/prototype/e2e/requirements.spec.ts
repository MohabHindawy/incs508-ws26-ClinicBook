// One click-through per requirement, following the test steps shown in the app (src/ui/scenarios.ts).
// Playwright only clicks what is visible and not covered, so an unreachable button fails the test.
import { expect, test as base } from '@playwright/test'
import type { Page } from '@playwright/test'

const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', (e) => errors.push(e.message))
    await use(errors)
    expect(errors, 'the browser console must stay free of errors').toEqual([])
  }, { auto: true }],
})

const start = async (page: Page, requirement: string) => {
  await page.goto('/')
  await page.getByLabel('Test a requirement').selectOption(requirement)
  await expect(page.getByRole('complementary', { name: 'Test steps' })).toContainText(requirement)
}

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const screen = (page: Page, id: string) => page.locator(`[data-screen="${id}"]`).first()
const toast = (page: Page) => page.locator('.toast')
const behindTheScenes = async (page: Page, name: string) => {
  await button(page, 'Behind the scenes').click()
  await button(page, name).click()
}
const jump = async (page: Page, to: string) => {
  await button(page, 'Change time').click()
  await page.getByTestId('jump-input').fill(to)
  await button(page, 'Jump').click()
}
const signIn = async (page: Page, name: string) => {
  await button(page, /^(Sign in|Anmelden)$/).first().click()
  await page.getByRole('dialog').getByRole('button', { name }).click()
}
const signOut = (page: Page) => button(page, /^(Sign out|Abmelden)$/).click()
const requestTime = async (page: Page, value: string) => {
  const details = page.locator('details.other-time')
  if (!(await details.getAttribute('open') !== null)) await details.locator('summary').click()
  await page.getByTestId('requested-time').fill(value)
  await button(page, 'Request').click()
}
const freeTime = (page: Page) => page.locator('.time:not(:disabled)').first()
const scheduleRow = (page: Page, text: string) => page.locator('.schedule tbody tr').filter({ hasText: text }).first()
const mails = (page: Page) => page.locator('.mail')
const entries = (page: Page) => page.locator('[data-entry]')
const pick = (page: Page, field: string, label: string) =>
  page.getByRole('combobox', { name: field, exact: true }).selectOption({ label })
const dates = async (page: Page, from: string, to = from) => {
  await pick(page, 'From', from)
  await pick(page, 'To', to)
}
const ssoAs = (page: Page, name: RegExp) => page.getByRole('dialog').getByRole('button', { name }).click()

test('R01 booking within the rules', async ({ page }) => {
  await start(page, 'R01')
  await freeTime(page).click()
  await button(page, /^Book (Mon|Tue|Wed|Thu|Fri)/).click()
  await expect(screen(page, 'P-Confirm')).toContainText('Booking number')

  await button(page, 'Book another').click()
  await requestTime(page, '22/12/2026 10:00')
  await expect(toast(page)).toContainText('BR-07 booking window')
  await requestTime(page, '07/12/2026 09:30')
  await expect(toast(page)).toContainText('BR-07 booking window')

  await requestTime(page, '09/12/2026 10:00')
  await button(page, 'Book another').click()
  await requestTime(page, '10/12/2026 10:00')
  await expect(toast(page)).toContainText('at most 2 future appointments')

  await button(page, 'Restart').click()
  await button(page, 'Change time').click()
  await button(page, '+1 day').click()
  await button(page, 'Change time').click()
  await page.getByRole('radio', { name: /Counselling/ }).check()
  await requestTime(page, '04/01/2027 10:10')
  await expect(screen(page, 'P-Confirm')).toContainText('04 Jan 2027')
  await button(page, 'Book another').click()
  await page.getByRole('radio', { name: /Counselling/ }).check()
  await requestTime(page, '10/12/2026 10:10')
  await expect(toast(page)).toContainText('only 1 future counselling')
})

test('R02 reschedule', async ({ page }) => {
  await start(page, 'R02')
  const first = page.locator('[data-booking]').first()
  const bookingNo = (await first.getAttribute('data-booking'))!
  await first.getByRole('button', { name: 'Reschedule' }).click()
  await freeTime(page).click()
  await button(page, /^Move to/).click()
  await expect(toast(page)).toContainText(`Rescheduled. ${bookingNo}`)

  await jump(page, '11/12/2026 12:00')
  await expect(page.locator('[data-booking]').getByRole('button')).toHaveCount(0)
})

test('R23 cancel until the start', async ({ page }) => {
  await start(page, 'R23')
  const first = page.locator('[data-booking]').first()
  const bookingNo = (await first.getAttribute('data-booking'))!
  await first.getByRole('button', { name: 'Cancel' }).click()
  await expect(screen(page, 'P-CancelConfirm')).toBeVisible()
  await button(page, 'Yes, cancel it').click()
  await expect(toast(page)).toContainText('The slot has been released')
  await expect(page.locator(`[data-booking="${bookingNo}"]`)).toContainText('Cancelled')

  await jump(page, '09/12/2026 11:01')
  await expect(page.locator('[data-booking]').getByRole('button')).toHaveCount(0)
})

test('R03 university sign-on only', async ({ page }) => {
  await start(page, 'R03')
  await button(page, 'Sign in with your university account').click()
  await expect(page.locator('input[type=password]')).toHaveCount(0)
  await page.getByRole('dialog').getByRole('button', { name: /Max Berger/ }).click()
  await expect(page.getByRole('dialog')).toContainText(/Access refused|Zugriff verweigert/)
  await page.getByRole('dialog').getByRole('button', { name: /Omar Hassan/ }).click()
  await expect(screen(page, 'P-MyAppointments')).toBeVisible()
  await expect(page.locator('input[type=password]')).toHaveCount(0)
})

test('R04 two reminders', async ({ page }) => {
  await start(page, 'R04')
  await expect(mails(page)).toHaveCount(0)
  await button(page, 'Next event').click()
  await expect(mails(page)).toHaveCount(1)
  await expect(mails(page).first()).toContainText('48h reminder')
  await button(page, 'Next event').click()
  await expect(mails(page)).toHaveCount(2)
  await expect(mails(page).first()).toContainText('3h reminder')
})

test('R05 one-time confirm link', async ({ page }) => {
  await start(page, 'R05')
  await button(page, 'Confirm attendance').click()
  await expect(screen(page, 'P-Confirmed')).toContainText('Booking number')
  await expect(screen(page, 'P-Confirmed')).not.toContainText('Sofia')
  await button(page, 'Back to the mailbox').click()
  await button(page, 'Confirm attendance').click()
  await expect(screen(page, 'P-Confirmed')).toContainText('already been used')
})

test('R24 reminders follow a change', async ({ page }) => {
  await start(page, 'R24')
  const withdrawn = page.getByTestId('send-log').locator('tr').filter({ hasText: 'withdrawn' })
  await button(page, 'Reschedule').click()
  await freeTime(page).click()
  await button(page, /^Move to/).click()
  await behindTheScenes(page, 'Reminder send log')
  await expect(withdrawn).toHaveCount(2)
  await button(page, 'Back to ClinicBook').click()
  await button(page, 'Cancel').click()
  await button(page, 'Yes, cancel it').click()
  await behindTheScenes(page, 'Reminder send log')
  await expect(withdrawn).toHaveCount(4)
})

test('R25 the cancel link needs a login', async ({ page }) => {
  await start(page, 'R25')
  await button(page, 'Cancel').click()
  await ssoAs(page, /Sofia Rossi/)
  await expect(screen(page, 'P-CancelConfirm')).toBeVisible()
  await button(page, 'Yes, cancel it').click()
  await expect(toast(page)).toContainText('Cancelled')
})

test('R06 delivery target', async ({ page }) => {
  await start(page, 'R06')
  await button(page, 'Run 1,000 reminder load test').click()
  await expect(screen(page, 'P-SendLog')).toContainText('PASS')
  await page.getByRole('checkbox', { name: /Degrade mail server/ }).check()
  await button(page, 'Run 1,000 reminder load test').click()
  await expect(screen(page, 'P-SendLog')).toContainText('FAIL')
})

test('R07 who sees and does what', async ({ page }) => {
  await start(page, 'R07')
  for (const attempt of ['Nurse adds a waitlist entry', 'Physician books an appointment',
    'Patient Lena cancels another patient’s appointment', 'Dr. Haddad cancels a colleague’s appointment']) {
    await button(page, attempt).click()
    await expect(toast(page)).toContainText('Access denied')
    await toast(page).getByRole('button', { name: 'Close' }).click()
  }
  const openAs = async (name: string) => {
    await button(page, new RegExp(`^${name}`)).click()
    await expect(screen(page, 'P-Schedule')).toBeVisible()
  }
  await openAs('Jana Novak')
  await expect(page.locator('.schedule tbody tr')).toHaveCount(4)
  await expect(screen(page, 'P-Schedule')).toContainText('@students.uni.example')

  await behindTheScenes(page, 'Roles and access')
  await openAs('Dr. Samir Haddad')
  await expect(page.locator('.schedule tbody tr')).toHaveCount(1)
  await expect(screen(page, 'P-Schedule')).not.toContainText('@')
  await expect(screen(page, 'P-Schedule')).not.toContainText(/Counselling|Sofia/)

  await behindTheScenes(page, 'Roles and access')
  await openAs('Nurse Tom Becker')
  await expect(page.locator('.schedule tbody tr')).toHaveCount(2)
  await expect(page.locator('.schedule tbody button')).toHaveCount(0)

  await behindTheScenes(page, 'Roles and access')
  await openAs('Ms. Eva Lindgren')
  await expect(screen(page, 'P-Schedule')).toContainText('Counselling')

  await behindTheScenes(page, 'Roles and access')
  await button(page, /^Sofia Rossi/).click()
  await button(page, 'Book appointment').click()
  await page.getByRole('radio', { name: /Nurse appointment/ }).check()
  await button(page, 'Wed, 09 Dec 2026').click()
  await expect(button(page, '11:00 taken')).toBeDisabled()
  await expect(screen(page, 'P-Book')).not.toContainText(/Omar|Lena|Haddad|Weber/)
})

test('R08 stored records are unreadable', async ({ page }) => {
  await start(page, 'R08')
  await expect(screen(page, 'P-EncryptionStatus')).toContainText('PASS: none of')
  await expect(screen(page, 'P-EncryptionStatus')).toContainText('Control')
  await expect(button(page, 'Decrypt with key')).toHaveCount(3) // one booking and two waitlist entries
  await button(page, 'Decrypt with key').first().click()
  await expect(screen(page, 'P-EncryptionStatus').locator('pre')).toContainText('bookingNo')
  const stored = await page.evaluate(() => localStorage.getItem('clinicbook.encrypted-records'))
  expect(stored).toBeTruthy()
  expect(stored).not.toMatch(/Omar|Lena|Sofia|Counselling|Lindgren/)
})

test('R09 every message is neutral', async ({ page }) => {
  const personal = /Omar|Hassan|Sofia|Rossi|S-207745|ounsel|Beratung|Lindgren/
  await start(page, 'R09')
  await expect(mails(page).first().locator('pre')).not.toContainText(personal)
  await button(page, 'Confirm attendance').click()
  await expect(screen(page, 'P-Confirmed')).toContainText('Attendance confirmed')
  await expect(screen(page, 'P-Confirmed')).not.toContainText(personal)
  await button(page, 'Back to ClinicBook').click()
  await signIn(page, 'Omar Hassan')
  await button(page, 'Cancel').click()
  await button(page, 'Yes, cancel it').click()
  await behindTheScenes(page, 'Mail server')
  await expect(mails(page)).toHaveCount(2)
  await expect(mails(page).first()).toContainText('waitlist offer')
  for (const body of await mails(page).locator('pre').all()) await expect(body).not.toContainText(personal)
})

test('R13 changes cross within 60 seconds', async ({ page }) => {
  await start(page, 'R13')
  const log = page.getByTestId('exchange-log').locator('tbody tr')
  const before = await log.count()
  await button(page, 'Block next free time').click()
  await button(page, '+1 min').click()
  await expect(log).toHaveCount(before + 1)
  await expect(log.first()).toContainText('to ClinicBook')

  await button(page, 'Back to ClinicBook').click()
  await button(page, 'Cancel').first().click()
  await button(page, 'Yes, cancel it').click()
  await button(page, '+1 min').click()
  await behindTheScenes(page, 'MediDesk')
  await expect(log).toHaveCount(before + 2)
  await expect(log.first()).toContainText('to MediDesk')
  for (const delay of await log.locator('td:nth-child(4)').allInnerTexts()) expect(parseInt(delay)).toBeLessThanOrEqual(60)
  await expect(page.getByTestId('exchange-log')).not.toContainText(/@|\+49|waitlist/i)
})

test('R14 MediDesk wins on a free slot', async ({ page }) => {
  await start(page, 'R14')
  const blocks = page.getByTestId('cb-blocks').locator('li')
  await expect(blocks).toHaveCount(1)
  await button(page, 'Create a mismatch').click()
  await expect(blocks).toHaveCount(2)
  await button(page, 'Run sync check').click()
  await expect(blocks).toHaveCount(1)
})

test('R15 retry and error', async ({ page }) => {
  await start(page, 'R15')
  const error = page.locator('.banner[data-screen="P-SyncError"]')
  await button(page, 'Disconnect MediDesk').click()
  await button(page, 'Block next free time').click()
  for (let i = 0; i < 3; i++) await button(page, '+1 min').click()
  await expect(error).toHaveCount(0)
  await button(page, '+1 min').click()
  await expect(error).toBeVisible()
})

test('R26 booked and held slots are kept', async ({ page }) => {
  await start(page, 'R26')
  const alert = page.locator('.banner[data-screen="P-Conflict"]')
  await button(page, 'Block a booked slot in MediDesk').click()
  await button(page, '+1 min').click()
  await expect(alert.filter({ hasText: 'The booking was kept' })).toBeVisible()
  await button(page, 'Block a held slot in MediDesk').click()
  await button(page, '+1 min').click()
  await expect(alert.filter({ hasText: 'The hold was kept' })).toBeVisible()
})

test('R27 recovery replays the waiting changes', async ({ page }) => {
  await start(page, 'R27')
  const error = page.locator('.banner[data-screen="P-SyncError"]')
  const log = page.getByTestId('exchange-log').locator('tbody tr')
  const before = await log.count()
  await button(page, 'Disconnect MediDesk').click()
  await button(page, 'Block next free time').click()
  await button(page, 'Block next free time').click()
  for (let i = 0; i < 4; i++) await button(page, '+1 min').click()
  await expect(error).toBeVisible()
  await button(page, 'Reconnect MediDesk').click()
  await button(page, '+1 min').click()
  await expect(error).toHaveCount(0)
  await expect(page.getByText('0 change(s) waiting')).toBeVisible()
  await expect(log).toHaveCount(before + 2)
})

test('R16 join the waitlist', async ({ page }) => {
  await start(page, 'R16')
  const join = () => button(page, 'Join waitlist').click()
  await pick(page, 'Appointment type', 'Counselling')
  await dates(page, 'Thu, 10 Dec 2026')
  await join()
  await expect(entries(page)).toHaveCount(1)

  await dates(page, 'Wed, 09 Dec 2026')
  await join()
  await expect(toast(page)).toContainText('still a free slot')
  await expect(page.getByTestId('free-slots').getByRole('button').first()).toBeVisible()
  await expect(entries(page)).toHaveCount(1)

  await dates(page, 'Thu, 10 Dec 2026')
  await join()
  await join()
  await expect(entries(page)).toHaveCount(3)
  await join()
  await expect(toast(page)).toContainText('already 3 active waitlist entries')

  await signOut(page)
  await signIn(page, 'Jana Novak')
  await button(page, 'Waitlist').click()
  await pick(page, 'Patient', 'Lena Hoffmann')
  await pick(page, 'Appointment type', 'Counselling')
  await dates(page, 'Thu, 10 Dec 2026')
  await join()
  await expect(entries(page)).toHaveCount(4)
})

test('R17 leave the waitlist', async ({ page }) => {
  await start(page, 'R17')
  await expect(entries(page)).toHaveCount(1)
  await button(page, 'Leave waitlist').click()
  await expect(entries(page)).toHaveCount(0)
  await signOut(page)
  await signIn(page, 'Jana Novak')
  await button(page, 'Waitlist').click()
  await expect(entries(page)).toHaveCount(1)
  await button(page, 'Leave waitlist').click()
  await expect(entries(page)).toHaveCount(0)
})

test('R18 a released slot is held, or freed under 2 hours', async ({ page }) => {
  await start(page, 'R18')
  const cancelIt = async () => {
    await button(page, 'Cancel').click()
    await button(page, 'Yes, cancel it').click()
  }
  await cancelIt()
  await behindTheScenes(page, 'Slot release')
  await expect(page.getByTestId('holds')).toContainText('held for Sofia Rossi')
  await button(page, '+1 min').click()
  await behindTheScenes(page, 'MediDesk')
  await page.getByLabel('Clinician', { exact: true }).selectOption('lindgren')
  await expect(screen(page, 'P-Sync')).toContainText('held')

  await button(page, 'Restart').click()
  await jump(page, '10/12/2026 08:40')
  await cancelIt()
  await behindTheScenes(page, 'Slot release')
  await expect(page.getByTestId('holds')).toContainText('No active hold')
  await expect(page.getByTestId('release-log')).toContainText('less than 2 hours')
})

test('R19 the offer e-mail', async ({ page }) => {
  await start(page, 'R19')
  await expect(mails(page)).toHaveCount(1)
  const body = mails(page).first().locator('pre')
  await expect(body).toContainText('Booking number')
  await expect(body).not.toContainText(/Sofia|Rossi|ounsel|Lindgren/)
  await expect(button(page, 'Accept')).toBeVisible()
})

test('R20 accept an offer after signing in', async ({ page }) => {
  await start(page, 'R20')
  const accept = async (name: RegExp) => {
    await button(page, 'Accept').click()
    await ssoAs(page, name)
  }
  await accept(/Omar Hassan/)
  await expect(screen(page, 'P-AcceptOffer')).toContainText('different university account')
  await behindTheScenes(page, 'Mail server')
  await accept(/Sofia Rossi/)
  await expect(screen(page, 'P-AcceptOffer')).toContainText('Appointment booked')
  await button(page, 'See my appointments').click()
  await expect(page.locator('[data-booking]')).toHaveCount(1)
  await behindTheScenes(page, 'Mail server')
  await accept(/Sofia Rossi/)
  await expect(screen(page, 'P-AcceptOffer')).toContainText('no longer valid')
})

test('R21 an expired offer moves on, then the slot is free', async ({ page }) => {
  await start(page, 'R21')
  const holds = page.getByTestId('holds')
  const later = async () => {
    await button(page, 'Change time').click()
    await button(page, '+15 min').click()
    await button(page, 'Change time').click()
  }
  await expect(holds).toContainText('held for Sofia Rossi')
  await later()
  await expect(holds).toContainText('held for Lena Hoffmann')
  await later()
  await expect(holds).toContainText('No active hold')
})

// ---------- usability checks ----------

test('the start page shows only ClinicBook and the demo bar', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('complementary', { name: 'Test steps' })).toHaveCount(0)
  // Logo, two language buttons, sign in, hero button, two footer links, and five demo-bar buttons.
  expect(await page.locator('button:visible').count()).toBeLessThanOrEqual(12)
})

test('a dialog for a low row opens on screen', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 560 })
  await page.goto('/')
  await signIn(page, 'Jana Novak')
  await page.locator('.schedule tbody tr').last().getByRole('button', { name: 'Cancel' }).click()
  await expect(screen(page, 'P-CancelConfirm')).toBeInViewport()
  await button(page, 'Yes, cancel it').click()
  await expect(toast(page)).toBeInViewport()
})

test('a patient can book on a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('/')
  await signIn(page, 'Sofia Rossi')
  await button(page, 'Book appointment').click()
  await freeTime(page).click()
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await button(page, /^Book (Mon|Tue|Wed|Thu|Fri)/).click()
  await expect(screen(page, 'P-Confirm')).toBeVisible()
  expect(await overflow()).toBeLessThanOrEqual(0)
})

test('the reschedule dialog opens on the day and time the appointment has now', async ({ page }) => {
  await page.goto('/')
  await signIn(page, 'Jana Novak')
  await scheduleRow(page, 'Lena Hoffmann').getByRole('button', { name: 'Reschedule' }).click()
  await expect(button(page, 'Tue, 08 Dec 2026')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, '10:00 current time')).toBeDisabled()
})

// ---------- brand and layout ----------

test('the header shows the ClinicBook logo in its own bundled font', async ({ page }) => {
  await page.goto('/')
  const logo = page.getByRole('button', { name: 'ClinicBook home' })
  await expect(logo.locator('svg')).toBeVisible()
  await expect(logo).toContainText('ClinicBook')
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('600 24px "Fredoka Variable"'))).toBe(true)
})

test('the language switch turns ClinicBook German and back', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Deutsch').click()
  await expect(button(page, 'Mit Universitätskonto anmelden')).toBeVisible()
  await expect(button(page, 'Deutsch')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'English').click()
  await expect(button(page, 'Sign in with your university account')).toBeVisible()
})

test('booking is laid out as three titled steps', async ({ page }) => {
  await start(page, 'R01')
  for (const title of ['What do you need?', 'Choose a date and time', 'Review and book']) {
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  }
})

test('every ClinicBook button is large enough to tap on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('/')
  await signIn(page, 'Omar Hassan')
  for (const view of ['My appointments', 'Book appointment', 'Waitlist']) {
    await button(page, view).click()
    const small = await page.locator('.surface button:visible').evaluateAll((list) => list
      .filter((b) => b.getBoundingClientRect().height < 40 && !b.classList.contains('link'))
      .map((b) => `${b.textContent} ${Math.round(b.getBoundingClientRect().height)}px`))
    expect(small, view).toEqual([])
  }
})

// ---------- pop-up messages and date entry ----------

test('a pop-up message closes by itself after 8 seconds', async ({ page }) => {
  await page.clock.install()
  await start(page, 'R07')
  await button(page, 'Nurse adds a waitlist entry').click()
  await expect(toast(page)).toContainText('Access denied')
  await page.clock.runFor(7000)
  await expect(toast(page)).toBeVisible()
  await page.clock.runFor(1500)
  await expect(toast(page)).toHaveCount(0)
})

test('a newer pop-up gets its own full 8 seconds', async ({ page }) => {
  await page.clock.install()
  await start(page, 'R07')
  await button(page, 'Nurse adds a waitlist entry').click()
  await page.clock.runFor(6000)
  await button(page, 'Physician books an appointment').click()
  await page.clock.runFor(6000)
  await expect(toast(page)).toBeVisible()
  await page.clock.runFor(2500)
  await expect(toast(page)).toHaveCount(0)
})

test('the sign-on error closes after 8 seconds but the sign-on window stays', async ({ page }) => {
  await page.clock.install()
  await start(page, 'R03')
  await button(page, 'Sign in with your university account').click()
  await page.getByRole('dialog').getByRole('button', { name: /Max Berger/ }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
  await page.clock.runFor(8500)
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('R15: the synchronisation error stays until synchronisation succeeds', async ({ page }) => {
  await page.clock.install()
  await start(page, 'R15')
  await button(page, 'Disconnect MediDesk').click()
  await button(page, 'Block next free time').click()
  for (let i = 0; i < 4; i++) await button(page, '+1 min').click()
  await page.clock.runFor(60_000)
  await expect(page.locator('.banner[data-screen="P-SyncError"]')).toBeVisible()
})

test('date boxes are typed as day, month, year', async ({ page }) => {
  await start(page, 'R01')
  await page.locator('details.other-time summary').click()
  const box = page.getByTestId('requested-time')
  await expect(box).toHaveAttribute('placeholder', 'DD/MM/YYYY HH:MM')
  await box.fill('12/22/2026 10:00')
  await box.blur()
  await expect(page.getByText('Use day/month/year and a 24-hour time')).toBeVisible()
  await expect(button(page, 'Request')).toBeDisabled()
  await box.fill('09/12/2026 10:00')
  await box.press('Enter')
  await expect(screen(page, 'P-Confirm')).toContainText('09 Dec 2026')
  await button(page, 'Change time').click()
  await expect(page.getByTestId('jump-input')).toHaveValue('07/12/2026 09:01')
  await expect(page.locator('input[type=datetime-local]')).toHaveCount(0)
})

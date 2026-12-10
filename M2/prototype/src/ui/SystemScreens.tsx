// Windows into the simulated systems: mail server, send log, MediDesk, access control and encryption.
// A real ClinicBook user would not see these. They exist so each requirement can be checked.
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Ban, CalendarCheck, CalendarX, CheckCheck, Hourglass, Link2Off, Lock, LockOpen, Mail, Play, Plug, RefreshCw, ShieldBan, Shuffle,
  Unplug,
} from 'lucide-react'
import { BR01, BR02, visibleAppointments } from '../domain/access.ts'
import { book, cancel } from '../domain/booking.ts'
import { parseDateTimeInput } from '../domain/dates.ts'
import { confirmAttendance, deliveryCompliance, formatDate, formatTime, loadTest, openCancelLink, setMailDegraded } from '../domain/messages.ts'
import { MINUTE, RETRIES_BEFORE_ERROR, TYPE_RULES, USERS, userById } from '../domain/model.ts'
import type { Email, NeutralFields, Result, Role, State } from '../domain/model.ts'
import { addDays, isTaken, isWeekday, slotStarts, startOfDay } from '../domain/slots.ts'
import { introduceMismatch, mdBlock, mdCancelAppointment, mdMoveAppointment, mdUnblock, runSyncCheck, setConnected } from '../domain/sync.ts'
import { decryptRecord, encryptRecord, newKey } from '../domain/vault.ts'
import { activeHolds, joinWaitlist } from '../domain/waitlist.ts'
import type { Sealed } from '../domain/vault.ts'
import { Avatar, DateTimeField, Group, ROLE_NAMES } from './bits.tsx'
import { Screen, Trace, useApp } from './context.tsx'

const stamp = (t: number) => `${formatDate(t, 'en')} ${formatTime(t)}:${String(new Date(t).getSeconds()).padStart(2, '0')}`

export function MailPage() {
  const { state, run, user, requireLogin, signOut, go, setFocusAppt } = useApp()
  const [page, setPage] = useState<{ result: Result<NeutralFields>; lang: 'en' | 'de' }>()
  const mails = [...state.emails].reverse()

  const openConfirm = (mail: Email) => setPage({ result: run((s) => confirmAttendance(s, mail.confirmToken!, mail.lang)), lang: mail.lang })

  const openCancel = (mail: Email) => {
    const result = openCancelLink(state, mail.cancelToken!)
    if (!result.ok) {
      setPage({ result, lang: mail.lang })
      return
    }
    // R25: the link never cancels by itself. A signed-out visitor must sign in first (R03).
    if (user?.role === 'patient') {
      setFocusAppt(result.value)
      go('mine')
    } else {
      if (user) signOut()
      requireLogin({ page: 'mine', apptId: result.value })
    }
  }

  // R20: the link only identifies the hold. Whoever follows it has to sign in at the University first.
  const openAccept = (mail: Email) => {
    if (user) signOut()
    requireLogin({ page: 'offer', offerToken: mail.offerToken })
  }

  if (page) {
    const de = page.lang === 'de'
    const r = page.result
    return (
      <Screen id="P-Confirmed" reqs="R05, R09" title={r.ok ? (de ? 'Teilnahme bestätigt' : 'Attendance confirmed') : (de ? 'Link-Status' : 'Link status')}>
        <p className="hint">{de ? 'Über den E-Mail-Link geöffnet, ohne Anmeldung.' : 'Opened from the e-mail link, without signing in.'}</p>
        {r.ok ? (
          <dl className="facts">
            <dt>{de ? 'Datum' : 'Date'}</dt><dd>{r.value.date}</dd>
            <dt>{de ? 'Uhrzeit' : 'Time'}</dt><dd>{r.value.time}</dd>
            <dt>{de ? 'Ort' : 'Location'}</dt><dd>{r.value.location}</dd>
            <dt>{de ? 'Buchungsnummer' : 'Booking number'}</dt><dd>{r.value.bookingNo}</dd>
          </dl>
        ) : <p className="callout error" role="alert">{r.message[page.lang]}</p>}
        <div className="actions"><button onClick={() => setPage(undefined)}><ArrowLeft size={16} />{de ? 'Zurück zum Postfach' : 'Back to the mailbox'}</button></div>
      </Screen>
    )
  }

  const one = (mail: Email) => {
    const offered = mail.kind === 'offer'
    return (
      <li key={mail.id} className="mail" data-screen={offered ? 'P-OfferEmail' : 'P-ReminderEmail'}>
        <div className="screen-head">
          <h3><Mail size={18} />{mail.subject}</h3>
          {offered ? <Trace id="P-OfferEmail" reqs="R09, R19" /> : <Trace id="P-ReminderEmail" reqs="R04, R05, R09, R24, R25" />}
        </div>
        <p className="hint">
          To {mail.to} · sent {stamp(mail.sentAt)} · {offered ? 'waitlist offer' : `${mail.kind.replace('reminder-', '')} reminder`}
        </p>
        <pre>{mail.body}</pre>
        {mail.confirmToken && (
          <div className="actions">
            <button className="primary" onClick={() => openConfirm(mail)}><CheckCheck size={17} />{mail.lang === 'de' ? 'Teilnahme bestätigen' : 'Confirm attendance'}</button>
            <button className="danger-quiet" onClick={() => openCancel(mail)}><CalendarX size={16} />{mail.lang === 'de' ? 'Stornieren' : 'Cancel'}</button>
          </div>
        )}
        {offered && (
          <div className="actions">
            <button className="primary" onClick={() => openAccept(mail)}><CalendarCheck size={17} />{mail.lang === 'de' ? 'Annehmen' : 'Accept'}</button>
          </div>
        )}
      </li>
    )
  }

  return (
    <Screen id="P-ReminderEmail" reqs="R04, R05, R09, R19, R24, R25" title="University mail server (simulated)">
      <p className="hint">Newest first. {state.reminders.filter((r) => r.status === 'pending').length} reminder(s) are still waiting for their send time.</p>
      {!mails.length && <p>No e-mail sent yet.</p>}
      <ul className="mails">{mails.map(one)}</ul>
    </Screen>
  )
}

export function SendLogPage() {
  const { state, run } = useApp()
  const [report, setReport] = useState<ReturnType<typeof deliveryCompliance> & { label: string }>()
  const live = deliveryCompliance(state.reminders.filter((r) => r.status === 'sent')
    .map((r) => ({ scheduledAt: r.scheduledAt, sentAt: r.dispatchAt })))
  const verdict = (r: ReturnType<typeof deliveryCompliance>) => (
    <span className={r.passes ? 'badge ok' : 'badge bad'}>{r.passes ? 'PASS' : 'FAIL'} · {r.withinPercent.toFixed(1)}% of {r.total} within 10 min (target 99%)</span>
  )
  return (
    <Screen id="P-SendLog" reqs="R06" title="Reminder send log">
      <Group title="Load test" hint="Measures how many of 1,000 reminders leave within 10 minutes.">
        <div className="actions">
          <label className="check">
            <input type="checkbox" checked={state.mailDegraded} onChange={(e) => run((s) => setMailDegraded(s, e.target.checked))} />
            Degrade mail server (every 5th message takes 14 min)
          </label>
          <button className="primary" onClick={() => setReport({
            ...deliveryCompliance(loadTest(1000, state.mailDegraded)), label: state.mailDegraded ? 'degraded server' : 'healthy server',
          })}><Play size={16} />Run 1,000 reminder load test</button>
        </div>
      </Group>
      {report && <p role="status">Load test, {report.label}: {verdict(report)}</p>}
      <p>Demo log so far: {live.total ? verdict(live) : 'nothing sent yet.'}</p>
      <p className="hint">Delivery times are simulated. This shows how R06 would be measured. It does not prove a real mail server meets it.</p>
      <div className="table-wrap">
        <table data-testid="send-log">
          <thead><tr><th>Kind</th><th>Scheduled</th><th>Sent</th><th>Delay</th><th>State</th></tr></thead>
          <tbody>
            {[...state.reminders].sort((a, b) => a.scheduledAt - b.scheduledAt).map((r) => (
              <tr key={r.id} className={r.status === 'withdrawn' ? 'muted' : undefined}>
                <td>{r.kind}</td><td>{stamp(r.scheduledAt)}</td>
                <td>{r.status === 'sent' ? stamp(r.dispatchAt) : '—'}</td>
                <td>{r.status === 'sent' ? `${((r.dispatchAt - r.scheduledAt) / MINUTE).toFixed(1)} min` : '—'}</td>
                <td>{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Screen>
  )
}

const ROLE_ORDER: Role[] = ['patient', 'receptionist', 'physician', 'nurse', 'psychologist']
const ITEM_NAMES: Record<string, string> = {
  time: 'Appointment time and slot', type: 'Appointment type', clinician: 'Assigned clinician', identity: 'Patient identity',
  contact: 'Patient contact details', waitlist: 'Waitlist entries', counselling: 'Counselling indicator',
  book: 'Book', reschedule: 'Reschedule', cancel: 'Cancel',
}

function Matrix({ title, rows }: { title: string; rows: Record<string, Record<Role, string>> }) {
  return (
    <div className="table-wrap">
      <h3>{title}</h3>
      <table className="matrix">
        <thead><tr><th><span className="sr">Item</span></th>{ROLE_ORDER.map((r) => <th key={r}>{r}</th>)}</tr></thead>
        <tbody>
          {Object.entries(rows).map(([key, row]) => (
            <tr key={key}><th scope="row">{rows === BR02 && key === 'waitlist' ? 'Join or leave waitlist' : ITEM_NAMES[key]}</th>
              {ROLE_ORDER.map((r) => <td key={r} className={`scope-${row[r]}`}>{row[r]}{key === 'time' && r === 'patient' ? ' *' : ''}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function RolesPage() {
  const { state, run, signInAs, report, setNotice } = useApp()
  const someones = (notPatient: string) => state.appointments.find((a) => a.patientId !== notPatient && a.status === 'booked')
  const othersAppt = state.appointments.find((a) => a.clinicianId !== 'haddad' && a.status === 'booked')

  const attempts: [string, (s: State) => Result<unknown>][] = [
    ['Nurse adds a waitlist entry', (s) => {
      const day = addDays(startOfDay(s.now), 3)
      return joinWaitlist(s, 'becker', { patientId: 'lena', type: 'general', from: day, to: day })
    }],
    ['Physician books an appointment', (s) => book(s, 'haddad', { patientId: 'lena', type: 'general', start: addDays(startOfDay(s.now), 3) + 9 * 60 * MINUTE })],
    ['Patient Lena cancels another patient’s appointment', (s) => cancel(s, 'lena', someones('lena')?.id ?? '')],
    ['Dr. Haddad cancels a colleague’s appointment', (s) => cancel(s, 'haddad', othersAppt?.id ?? '')],
  ]

  return (
    <>
      <Screen id="P-RoleSwitcher" reqs="R07" title="Roles and access">
        <p className="hint">Open ClinicBook as one of these accounts and compare what each can see.</p>
        <div className="split">
          {[true, false].map((patientGroup) => (
            <Group key={String(patientGroup)} title={patientGroup ? 'Open ClinicBook as a patient' : 'Open ClinicBook as staff'}>
              <div className="people">
                {USERS.filter((u) => u.active && (u.role === 'patient') === patientGroup).map((u) => (
                  <button key={u.id} className="person" onClick={() => signInAs(u.id)}>
                    <Avatar name={u.name} />
                    <span><b>{u.name}</b><small>{ROLE_NAMES[u.role].en}</small></span>
                  </button>
                ))}
              </div>
            </Group>
          ))}
        </div>
        <details>
          <summary>Which fields does each account receive right now?</summary>
          <div className="table-wrap">
          <table>
            <thead><tr><th>Account</th><th>Appointments received</th><th>Fields in each record</th></tr></thead>
            <tbody>
              {USERS.filter((u) => u.active).map((u) => {
                const rows = visibleAppointments(state, u.id)
                const fields = [...new Set(rows.flatMap(Object.keys))].filter((k) => !['id', 'durationMin', 'patientId', 'clinicianId'].includes(k))
                return <tr key={u.id}><td>{u.name}</td><td>{rows.length}</td><td><small>{fields.join(', ') || '—'}</small></td></tr>
              })}
            </tbody>
          </table>
          </div>
        </details>
      </Screen>
      <Screen id="P-AccessDenied" reqs="R07" title="Send a forbidden request">
        <p className="hint">These calls skip the buttons and go straight to the ClinicBook service functions, which check BR-02 on every request. In this prototype that service layer runs in the browser.</p>
        <div className="attempts">
          {attempts.map(([label, attempt]) => (
            <button key={label} onClick={() => {
              setNotice(undefined)
              report(run(attempt))
            }}><ShieldBan size={18} />{label}</button>
          ))}
        </div>
        {state.denials.length > 0 && (
          <ul>
            {state.denials.map((d, i) => <li key={i}>{stamp(d.at)} · <Ban size={14} /> <b>Access denied</b> · {userById(d.actorId).name} tried to {d.action}</li>)}
          </ul>
        )}
      </Screen>
      <details className="screen">
        <summary>Show the permission tables (BR-01 and BR-02)</summary>
        <Matrix title="BR-01: what each role sees" rows={BR01} />
        <p className="hint">* For other people’s slots a patient sees only free or taken.</p>
        <Matrix title="BR-02: what each role does" rows={BR02} />
      </details>
    </>
  )
}

interface StoredRow {
  id: string
  sealed: Sealed
}

const STORAGE_KEY = 'clinicbook.encrypted-records'

function plainRecords(state: State) {
  const person = (id: string) => {
    const p = userById(id)
    return { patient: p.name, universityId: p.universityId, email: p.email, phone: p.phone }
  }
  const booking = (a: State['appointments'][number] | State['holds'][number]) => ({
    id: a.id, bookingNo: a.bookingNo, ...person(a.patientId),
    type: TYPE_RULES[a.type].label.en, clinician: userById(a.clinicianId).name, start: stamp(a.start),
  })
  return [
    ...state.appointments.map(booking),
    ...activeHolds(state).map(booking),
    ...state.waitlist.map((w) => ({
      id: w.id, ...person(w.patientId), type: TYPE_RULES[w.type].label.en, from: stamp(w.from), to: stamp(w.to),
    })),
  ]
}

export function EncryptionPage() {
  const { state } = useApp()
  const key = useRef<Promise<CryptoKey> | null>(null)
  const [rows, setRows] = useState<StoredRow[]>([])
  const [scan, setScan] = useState<{ terms: number; found: string[]; control: number }>()
  const [opened, setOpened] = useState<{ id: string; text: string }>()

  useEffect(() => {
    let alive = true
    void (async () => {
      key.current ??= newKey()
      const k = await key.current
      const records = plainRecords(state)
      const sealed = await Promise.all(records.map(async (r) => ({ id: r.id, sealed: await encryptRecord(k, r) })))
      if (!alive) return
      // Write the records to browser storage, then scan exactly what was written.
      let stored = JSON.stringify(sealed)
      try {
        localStorage.setItem(STORAGE_KEY, stored)
        stored = localStorage.getItem(STORAGE_KEY) ?? stored
      } catch { /* storage blocked: scan the in-memory copy instead */ }
      const terms = [...new Set(records.flatMap((r) => [r.patient, r.universityId, r.email, r.phone, r.type, 'clinician' in r ? r.clinician : '']))]
        .filter(Boolean)
      setRows(sealed)
      const readable = JSON.stringify(records)
      setScan({ terms: terms.length, found: terms.filter((t) => stored.includes(t)), control: terms.filter((t) => readable.includes(t)).length })
      setOpened(undefined)
    })()
    return () => { alive = false }
  }, [state])

  return (
    <Screen id="P-EncryptionStatus" reqs="R08" title="Encryption status">
      <ul className="facts-list">
        <li><b>At rest:</b> each booking, hold and waitlist entry is encrypted with AES-256-GCM (Web Crypto) before it is written to browser storage under <code>{STORAGE_KEY}</code>.</li>
        <li><b>In transit:</b> simulated. The local demo has no network between ClinicBook, MediDesk and mail. A real deployment needs TLS on every connection.</li>
        <li><b>Open point:</b> the approved algorithms and key management are TBD-01 (University IT). The demo key lives only in this page’s memory.</li>
        <li><b>Limits:</b> the stored copy is refreshed when this page is open, and the running demo keeps its working data unencrypted in memory. “Decrypt with key” is an inspector tool for grading.</li>
      </ul>
      {scan && (
        <p role="status">
          <span className="badge bad">Control: the same scan on an unencrypted copy finds {scan.control} of {scan.terms}</span>{' '}
          <span className={scan.found.length ? 'badge bad' : 'badge ok'}>
            {scan.found.length ? `FAIL: readable in storage: ${scan.found.join(', ')}` : `PASS: none of ${scan.terms} sensitive values is readable in the stored data`}
          </span>
        </p>
      )}
      <div className="table-wrap">
        <table>
          <thead><tr><th><Lock size={14} /> Stored record (ciphertext)</th><th><span className="sr">Action</span></th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <code className="cipher">{row.sealed.data.slice(0, 96)}…</code>
                  {opened?.id === row.id && <pre>{opened.text}</pre>}
                </td>
                <td><button onClick={() => void (async () => {
                  const record = await decryptRecord(await key.current!, row.sealed)
                  setOpened({ id: row.id, text: JSON.stringify(record, null, 2) })
                })()}><LockOpen size={15} />Decrypt with key</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Screen>
  )
}

const MD_CLINICIANS = ['haddad', 'weber', 'becker', 'lindgren']

/** The next free 15 minute slot of a clinician, at least two hours ahead. */
function nextFree(state: State, clinicianId: string) {
  for (let i = 0; i < 30; i++) {
    const day = addDays(startOfDay(state.now), i)
    if (!isWeekday(day)) continue
    const start = slotStarts('general', day).find((t) => t > state.now + 120 * MINUTE && !isTaken(state, clinicianId, t, 15))
    if (start) return start
  }
  return undefined
}

export function MediDeskPage() {
  const { state, run, report, setNotice } = useApp()
  const [clinician, setClinician] = useState('weber')
  const [from, setFrom] = useState('')
  const [length, setLength] = useState(60)
  const entries = state.mdEntries.filter((e) => e.clinicianId === clinician && e.status !== 'cancelled').sort((a, b) => a.start - b.start)
  const unblocked = (a: { clinicianId: string; start: number }) => a.start > state.now
    && !state.blocks.some((b) => b.clinicianId === a.clinicianId && b.start === a.start)
  const booked = state.appointments.find((a) => a.status === 'booked' && unblocked(a))
  const held = activeHolds(state).find(unblocked)
  const sync = state.sync
  const tell = (text: string) => setNotice({ tone: 'ok', text })

  return (
    <>
      <Screen id="P-Sync" reqs="R13" title="MediDesk (simulated) and synchronisation">
        <Group title="Connection">
          <div className="status-line">
            <span className={sync.connected ? 'badge ok' : 'badge bad'}>
              {sync.connected ? <Plug size={14} /> : <Unplug size={14} />}{sync.connected ? 'Connected' : 'Disconnected'}
            </span>
            <span>{sync.pending.length} change(s) waiting</span>
            <span>{sync.nextAttemptAt ? `Next attempt ${stamp(sync.nextAttemptAt)}` : 'Nothing scheduled'}</span>
            <span>{sync.lastSyncAt ? `Last sync ${stamp(sync.lastSyncAt)}` : 'No sync yet'}</span>
          </div>
          <div data-screen="P-SyncError" className="actions">
            <button onClick={() => run((s) => setConnected(s, !s.sync.connected))}>
              {sync.connected ? <><Link2Off size={16} />Disconnect MediDesk</> : <><Plug size={16} />Reconnect MediDesk</>}
            </button>
            <Trace id="P-SyncError" reqs="R15, R27" />
            {sync.failing && (
              <span role="status">Failed retries: {sync.failedRetries}. {sync.errorShown
                ? 'Reception now sees the error.' : `Reception is told after ${RETRIES_BEFORE_ERROR} failed retries.`}</span>
            )}
          </div>
        </Group>
        <Group title="Clinician calendar in MediDesk" hint="Block time as a clinician would. Leave the time empty to use the next free slot.">
          <div className="form-row">
            <label>Clinician
              <select aria-label="Clinician" value={clinician} onChange={(e) => setClinician(e.target.value)}>
                {MD_CLINICIANS.map((id) => <option key={id} value={id}>{userById(id).name}</option>)}
              </select>
            </label>
            <div className="labelled">Block from (day/month/year)
              <DateTimeField label="Block from" value={from} onChange={setFrom} />
            </div>
            <label>Length
              <select aria-label="Block length" value={length} onChange={(e) => setLength(Number(e.target.value))}>
                {[15, 30, 60, 120].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </label>
            <button className="primary" disabled={from.trim() !== '' && parseDateTimeInput(from) === undefined} onClick={() => {
              const start = from.trim() ? parseDateTimeInput(from) : nextFree(state, clinician)
              if (!start) return
              run((s) => mdBlock(s, clinician, start, length))
              tell(`Blocked in MediDesk from ${stamp(start)}. ClinicBook receives it within 60 seconds.`)
            }}><Ban size={16} />{from ? 'Block time' : 'Block next free time'}</button>
          </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Start</th><th>Length</th><th>Entry</th><th /></tr></thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td>{stamp(e.start)}</td><td className="nowrap">{e.durationMin} min</td>
                  <td>{e.kind === 'block' ? 'Blocked' : [e.bookingNo, e.patientName, e.type && TYPE_RULES[e.type].label.en, e.status === 'booked' ? '' : e.status].filter(Boolean).join(' · ')}</td>
                  <td className="row-actions">
                    {e.kind === 'block' ? <button onClick={() => run((s) => mdUnblock(s, e.id))}>Unblock</button> : e.status === 'held' ? <Hourglass size={16} aria-label="Held" /> : (
                      <>
                        <button onClick={() => report(run((s) => mdMoveAppointment(s, e.id, e.start + 30 * MINUTE)), 'Moved 30 minutes later in MediDesk.')}>Move +30 min</button>
                        <button onClick={() => run((s) => mdCancelAppointment(s, e.id))}>Cancel</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {!entries.length && <tr><td colSpan={4}>Empty calendar.</td></tr>}
            </tbody>
          </table>
        </div>
        </Group>
      </Screen>
      <Screen id="P-Conflict" reqs="R14, R26" title="When the two systems disagree">
        <ul className="task-list">
          <li>
            <span><b>Make the systems disagree</b><small>ClinicBook gets a blocked time that MediDesk does not have.</small></span>
            <button onClick={() => {
              const start = nextFree(state, clinician)
              if (!start) return
              run((s) => introduceMismatch(s, clinician, start))
              tell(`ClinicBook now wrongly shows ${stamp(start)} as taken for ${userById(clinician).name}. MediDesk shows it free.`)
            }}><Shuffle size={16} />Create a mismatch</button>
          </li>
          <li>
            <span><b>Compare and repair</b><small>For a slot that is neither booked nor held, MediDesk wins.</small></span>
            <button disabled={!sync.connected} onClick={() => {
              run(runSyncCheck)
              tell('Sync check done. ClinicBook availability now matches MediDesk.')
            }}><RefreshCw size={16} />Run sync check</button>
          </li>
          <li>
            <span><b>Block a time that is already booked</b><small>The booking is kept and reception is alerted.</small></span>
            <button disabled={!booked} onClick={() => {
              run((s) => mdBlock(s, booked!.clinicianId, booked!.start, booked!.durationMin))
              tell(`MediDesk blocked the booked time of ${booked!.bookingNo}. Press “+1 min” at the top.`)
            }}><CalendarX size={16} />Block a booked slot in MediDesk</button>
          </li>
          <li>
            <span><b>Block a time that is held for an offer</b><small>The hold is kept and reception is alerted.</small></span>
            <button disabled={!held} onClick={() => {
              run((s) => mdBlock(s, held!.clinicianId, held!.start, held!.durationMin))
              tell(`MediDesk blocked the held time of ${held!.bookingNo}. Press “+1 min” at the top.`)
            }}><Hourglass size={16} />Block a held slot in MediDesk</button>
          </li>
        </ul>
        <h3>Time ClinicBook currently treats as blocked</h3>
        <ul data-testid="cb-blocks">
          {state.blocks.map((b) => <li key={b.id}>{userById(b.clinicianId).name} · {stamp(b.start)} · {b.durationMin} min</li>)}
          {!state.blocks.length && <li>None.</li>}
        </ul>
        <p className="hint">Reception alerts appear at the top of the page. The rule for booked and held slots is still a proposal (TBD-06).</p>
      </Screen>
      <section className="screen">
        <h2>Exchange log</h2>
        <p className="hint">Everything that crossed between the systems, newest first. No contact details and no waitlist entries (BR-09). A held slot carries no patient identity. Sending identity is open (TBD-05).</p>
        <div className="table-wrap">
          <table data-testid="exchange-log">
            <thead><tr><th>#</th><th>Direction</th><th>Delivered</th><th>Delay</th><th>Payload</th></tr></thead>
            <tbody>
              {[...state.wire].reverse().map((w) => (
                <tr key={w.seq}>
                  <td>{w.seq}</td><td>{w.direction === 'to-medidesk' ? 'to MediDesk' : 'to ClinicBook'}</td>
                  <td>{stamp(w.deliveredAt)}</td><td>{Math.round((w.deliveredAt - w.createdAt) / 1000)} s</td>
                  <td><code>{JSON.stringify(w.data)}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

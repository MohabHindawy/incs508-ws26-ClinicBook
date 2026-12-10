// F6 screens: joining and leaving the waitlist, accepting an offer, and a view of released slots.
import { useState } from 'react'
import { CalendarCheck, CircleCheck, CircleX, Hourglass, ListPlus, Mail, Trash2 } from 'lucide-react'
import { patients, visibleWaitlist } from '../domain/access.ts'
import { book } from '../domain/booking.ts'
import { formatDate, formatTime } from '../domain/messages.ts'
import { MAX_WAITLIST, MINUTE, TYPE_RULES, userById } from '../domain/model.ts'
import type { ApptType, Release, State, WaitlistEntry } from '../domain/model.ts'
import { addDays, freeSlots, isWeekday, startOfDay } from '../domain/slots.ts'
import { activeHolds, joinWaitlist, lastBookableDay, leaveWaitlist } from '../domain/waitlist.ts'
import { TYPE_ICONS } from './bits.tsx'
import { Screen, Trace, useApp } from './context.tsx'

const TYPES = Object.keys(TYPE_RULES) as ApptType[]
const SHOWN_FREE = 6

/** The opening days from today to the end of the BR-07 booking window of a type. */
function openingDays(type: ApptType, now: number) {
  const days: number[] = []
  for (let day = startOfDay(now); day <= lastBookableDay(type, now); day = addDays(day, 1)) if (isWeekday(day)) days.push(day)
  return days
}

export function WaitlistPage() {
  const { state, run, user, lang, tr, report, go } = useApp()
  const forOthers = user!.role === 'receptionist'
  const [patientId, setPatientId] = useState(forOthers ? patients()[0].id : user!.id)
  const [type, setType] = useState<ApptType>('general')
  const [fromPick, setFrom] = useState<number>()
  const [toPick, setTo] = useState<number>()
  const [free, setFree] = useState<number[]>([])
  const days = openingDays(type, state.now)
  const from = fromPick && days.includes(fromPick) ? fromPick : days[0]
  const to = toPick && days.includes(toPick) && toPick >= from ? toPick : from
  const entries = visibleWaitlist(state, user!.id)
  const when = (t: number) => `${formatDate(t, lang)}, ${formatTime(t, lang)}`

  const join = () => {
    const result = run((s) => joinWaitlist(s, user!.id, { patientId, type, from, to }))
    report(result, tr('Added to the waitlist. An e-mail follows if a slot is released.',
      'Auf der Warteliste. Wird ein Termin frei, folgt eine E-Mail.'))
    // R16: when a free slot exists, no entry is made and the free slots are shown instead.
    setFree(!result.ok && result.code === 'SLOT_FREE' ? freeSlots(state, type, from, to).slice(0, SHOWN_FREE) : [])
  }

  const bookNow = (start: number) => {
    if (report(run((s) => book(s, user!.id, { patientId, type, start })), tr(`Booked ${when(start)}.`, `${when(start)} gebucht.`))) {
      setFree([])
      go(forOthers ? 'schedule' : 'mine')
    }
  }

  const row = (entry: WaitlistEntry) => {
    const Icon = TYPE_ICONS[entry.type]
    const hold = activeHolds(state).find((h) => h.entryId === entry.id)
    return (
      <li key={entry.id} data-entry={entry.patientId}>
        <span className="person-line">
          <span className="type-icon"><Icon size={18} /></span>
          <span>
            <b>{TYPE_RULES[entry.type].label[lang]}</b>
            {forOthers && <small className="sub">{userById(entry.patientId).name}</small>}
            <small className="sub">{formatDate(entry.from, lang)} – {formatDate(entry.to, lang)}</small>
            <small className="sub">{tr('Joined', 'Eingetragen')} {when(entry.joinedAt)}</small>
          </span>
        </span>
        {hold && (
          <span className="badge held">
            <Hourglass size={14} />
            {tr(`${when(hold.start)} is held until ${formatTime(hold.expiresAt, lang)}. See the university e-mail.`,
              `${when(hold.start)} ist bis ${formatTime(hold.expiresAt, lang)} reserviert. Siehe Universitäts-E-Mail.`)}
          </span>
        )}
        <button className="danger-quiet" onClick={() => report(run((s) => leaveWaitlist(s, user!.id, entry.id)),
          tr('The waitlist entry was deleted.', 'Der Wartelisteneintrag wurde gelöscht.'))}>
          <Trash2 size={16} />{tr('Leave waitlist', 'Warteliste verlassen')}
        </button>
      </li>
    )
  }

  const dayOptions = (list: number[]) => list.map((d) => <option key={d} value={d}>{formatDate(d, lang)}</option>)

  return (
    <Screen id="P-WaitlistJoin" reqs="R16, R17" title={tr('Waitlist', 'Warteliste')}
      intro={tr(`No free time in your dates? Join the waitlist (at most ${MAX_WAITLIST} entries).`,
        `Kein freier Termin in Ihrem Zeitraum? Tragen Sie sich ein (höchstens ${MAX_WAITLIST} Einträge).`)}>
      <div className="form-row">
        {forOthers && (
          <label>{tr('Patient', 'Patient')}
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              {patients().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <label>{tr('Appointment type', 'Terminart')}
          <select value={type} onChange={(e) => { setType(e.target.value as ApptType); setFree([]) }}>
            {TYPES.map((key) => <option key={key} value={key}>{TYPE_RULES[key].label[lang]}</option>)}
          </select>
        </label>
        <label>{tr('From', 'Von')}
          <select value={from} onChange={(e) => { setFrom(Number(e.target.value)); setFree([]) }}>{dayOptions(days)}</select>
        </label>
        <label>{tr('To', 'Bis')}
          <select value={to} onChange={(e) => { setTo(Number(e.target.value)); setFree([]) }}>
            {dayOptions(days.filter((d) => d >= from))}
          </select>
        </label>
        <button className="primary" onClick={join}><ListPlus size={17} />{tr('Join waitlist', 'Auf die Warteliste')}</button>
      </div>

      {free.length > 0 && (
        <section className="group" data-testid="free-slots">
          <h3>{tr('Free times in your dates', 'Freie Zeiten in Ihrem Zeitraum')}</h3>
          <p className="hint">{tr('No waitlist entry was made. Book one of these, or choose other dates.',
            'Es wurde kein Eintrag angelegt. Buchen Sie eine Zeit oder wählen Sie andere Tage.')}</p>
          <div className="actions">
            {free.map((start) => (
              <button key={start} onClick={() => bookNow(start)}><CalendarCheck size={16} />{when(start)}</button>
            ))}
          </div>
        </section>
      )}

      <h3>{forOthers ? tr('All entries', 'Alle Einträge') : tr('Your entries', 'Ihre Einträge')} <span className="count">{entries.length}</span></h3>
      {!entries.length && <p className="hint">{tr('No active entry.', 'Kein aktiver Eintrag.')}</p>}
      <ul className="list">{entries.map(row)}</ul>
    </Screen>
  )
}

/** R20: shown after the University sign-on that the Accept link asks for. */
export function AcceptPage() {
  const { offer, user, lang, tr, go, signOut } = useApp()
  const patient = user?.role === 'patient'
  return (
    <Screen id="P-AcceptOffer" reqs="R20"
      title={offer?.ok ? tr('Appointment booked', 'Termin gebucht') : tr('Offer not accepted', 'Angebot nicht angenommen')}>
      {offer?.ok ? (
        <div className="success" data-screen="P-Confirm">
          <CircleCheck size={44} />
          <dl className="facts">
            <dt>{tr('Date', 'Datum')}</dt><dd>{formatDate(offer.value.start, lang)}</dd>
            <dt>{tr('Time', 'Uhrzeit')}</dt><dd>{formatTime(offer.value.start, lang)} ({offer.value.durationMin} min)</dd>
            <dt>{tr('Type', 'Terminart')}</dt><dd>{TYPE_RULES[offer.value.type].label[lang]}</dd>
            <dt>{tr('Booking number', 'Buchungsnummer')}</dt><dd>{offer.value.bookingNo}</dd>
          </dl>
        </div>
      ) : <p className="callout error" role="alert"><CircleX size={20} />{offer?.message[lang]}</p>}
      <div className="actions">
        {patient
          ? <button className="primary" onClick={() => go('mine')}><CalendarCheck size={17} />{tr('See my appointments', 'Meine Termine ansehen')}</button>
          : <button onClick={signOut}>{tr('Sign out', 'Abmelden')}</button>}
      </div>
    </Screen>
  )
}

const outcome = (r: Release) => r.outcome === 'held' ? `Held for ${userById(r.patientId!).name}, the earliest eligible entry`
  : r.outcome === 'too-late' ? 'Free at once: the slot starts in less than 2 hours'
    : 'Free at once: no eligible waitlist entry'
const SKIPPED = { limit: 'over the BR-07 limit', declined: 'already let this slot expire', 'has-offer': 'already has an offer' }

const slotText = (s: { start: number; clinicianId: string }) =>
  `${formatDate(s.start, 'en')} ${formatTime(s.start)} · ${userById(s.clinicianId).name}`

/** A grading view of F6. ClinicBook users do not see it. */
export function ReleasePage() {
  const { state } = useApp()
  return (
    <Screen id="P-SlotRelease" reqs="R18, R21" title="Released slots and holds">
      <p className="hint">A hold lasts 15 minutes. A slot starting in less than 2 hours is not offered (BR-10, assumed, TBD-12).</p>
      <h3>Active holds</h3>
      <ul className="list" data-testid="holds">
        {activeHolds(state).map((h) => (
          <li key={h.id}>
            <span><b>{slotText(h)}</b><small className="sub">{h.bookingNo} · held for {userById(h.patientId).name}</small></span>
            <span className="badge held"><Hourglass size={14} />{Math.ceil((h.expiresAt - state.now) / MINUTE)} min left, until {formatTime(h.expiresAt)}</span>
          </li>
        ))}
        {!activeHolds(state).length && <li>No active hold.</li>}
      </ul>
      <h3>Waitlist, longest waiting first</h3>
      <Entries state={state} />
      <h3>What happened to each released slot</h3>
      <div className="table-wrap">
        <table data-testid="release-log">
          <thead><tr><th>Released</th><th>Slot</th><th>Result</th></tr></thead>
          <tbody>
            {[...state.releases].reverse().map((r, i) => (
              <tr key={i}>
                <td>{formatDate(r.at, 'en')} {formatTime(r.at)}</td>
                <td>{slotText(r)}</td>
                <td>
                  {outcome(r)}
                  {r.skipped.map((k) => <small className="sub" key={k.patientId}>Skipped {userById(k.patientId).name}: {SKIPPED[k.reason]}</small>)}
                </td>
              </tr>
            ))}
            {!state.releases.length && <tr><td colSpan={3}>No booked slot has been released yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="hint"><Mail size={14} /> Offers are under Behind the scenes → Mail server. <Trace id="P-SimulateTime" reqs="R21" /></p>
    </Screen>
  )
}

function Entries({ state }: { state: State }) {
  return (
    <ul className="list">
      {[...state.waitlist].sort((a, b) => a.joinedAt - b.joinedAt).map((w) => (
        <li key={w.id}>
          <b>{userById(w.patientId).name}</b>
          <small>{TYPE_RULES[w.type].label.en} · {formatDate(w.from, 'en')} – {formatDate(w.to, 'en')} · joined {formatTime(w.joinedAt)}</small>
        </li>
      ))}
      {!state.waitlist.length && <li>Empty.</li>}
    </ul>
  )
}

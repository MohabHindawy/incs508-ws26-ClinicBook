import { useState } from 'react'
import {
  Bell, CalendarCheck, CalendarClock, CalendarPlus, CalendarX, CircleCheck, Clock3, Hourglass, Info, Lock, LogIn,
  MapPin, ShieldCheck, UserRound,
} from 'lucide-react'
import { patients, visibleAppointments } from '../domain/access.ts'
import type { AppointmentView } from '../domain/access.ts'
import { book } from '../domain/booking.ts'
import { parseDateTimeInput } from '../domain/dates.ts'
import { formatDate, formatTime } from '../domain/messages.ts'
import { LOCATION, MAX_FUTURE, MAX_FUTURE_COUNSELLING, MINUTE, TYPE_RULES, USERS, userById } from '../domain/model.ts'
import type { Appointment, ApptType } from '../domain/model.ts'
import { Avatar, DateTimeField, ROLE_NAMES, StatusBadge, Step, TYPE_ICONS } from './bits.tsx'
import { LogoMark } from './brand.tsx'
import { Modal, Screen, Trace, useApp } from './context.tsx'
import { CancelPanel, DateTile, ReschedulePanel, SlotPicker, statusOf } from './shared.tsx'

const TYPES = Object.keys(TYPE_RULES) as ApptType[]

export function HomePage() {
  const { tr, lang, requireLogin } = useApp()
  return (
    <section className="hero">
      <div className="hero-main">
        <LogoMark size={64} />
        <h1>{tr('Book your Health Center appointment online', 'Buchen Sie Ihren Termin online')}</h1>
        <p>{tr('For enrolled students and university employees. No phone queue.',
          'Für eingeschriebene Studierende und Beschäftigte. Ohne Warteschlange am Telefon.')}</p>
        <button className="primary big" onClick={() => requireLogin()}>
          <LogIn size={20} />{tr('Sign in with your university account', 'Mit Universitätskonto anmelden')}
        </button>
        <p className="hint reassure">
          <Lock size={15} />{tr('ClinicBook never asks for or stores a password.', 'ClinicBook fragt nie nach einem Passwort und speichert keines.')}
        </p>
      </div>
      {/* The facts a patient wants before signing in, all taken from the BR-07 values. */}
      <aside className="hero-info">
        <h2><Clock3 size={18} />{tr('Opening hours', 'Öffnungszeiten')}</h2>
        <p><b>{tr('Monday to Friday, 08:00 to 16:00', 'Montag bis Freitag, 08:00 bis 16:00 Uhr')}</b></p>
        <h2><CalendarPlus size={18} />{tr('What you can book', 'Was Sie buchen können')}</h2>
        <ul>
          {TYPES.map((key) => {
            const Icon = TYPE_ICONS[key]
            return (
              <li key={key}>
                <span className="type-icon"><Icon size={18} /></span>
                <span>
                  <b>{TYPE_RULES[key].label[lang]}</b>
                  <small>{TYPE_RULES[key].durationMin} min · {tr(`up to ${TYPE_RULES[key].windowDays} days ahead`, `bis ${TYPE_RULES[key].windowDays} Tage im Voraus`)}</small>
                </span>
              </li>
            )
          })}
        </ul>
        <p className="hint"><MapPin size={14} />{LOCATION}</p>
      </aside>
    </section>
  )
}

/** R03: a stand-in for the University sign-on page. ClinicBook itself has no login form. */
export function SsoDialog({ onCancel }: { onCancel: () => void }) {
  const { signInAs, notice, tr } = useApp()
  return (
    <Modal onClose={onCancel} className="sso">
      <div data-screen="P-Login">
        <p className="sso-bar">sso.university.example · SIMULATED · not part of ClinicBook</p>
        <h2>University Single Sign-On</h2>
        <p className="hint">Pick a demo account. The real service asks for credentials on its own page, so ClinicBook has no password field.</p>
        {notice?.screen === 'P-Login' && <p className="callout error" role="alert">{notice.text}</p>}
        {[true, false].map((patientGroup) => (
          <div key={String(patientGroup)}>
            <h3>{patientGroup ? 'Patients' : 'Health Center staff'}</h3>
            <ul>
              {USERS.filter((u) => (u.role === 'patient') === patientGroup).map((u) => (
                <li key={u.id}>
                  <button className="person" onClick={() => signInAs(u.id)}>
                    <Avatar name={u.name} />
                    <span>
                      <b>{u.name}</b>
                      <small>{ROLE_NAMES[u.role].en}{!u.active ? ' · inactive account' : u.lang === 'de' ? ' · German' : ''}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="actions end">
          <Trace id="P-Login" reqs="R03, R20, R25" />
          <button onClick={onCancel}>{tr('Cancel', 'Abbrechen')}</button>
        </div>
      </div>
    </Modal>
  )
}

export function BookPage() {
  const { state, run, user, lang, tr, report, go, setNotice } = useApp()
  const forOthers = user!.role === 'receptionist'
  const [patientId, setPatientId] = useState(forOthers ? patients()[0].id : user!.id)
  const [type, setType] = useState<ApptType>('general')
  const [slot, setSlot] = useState<number>()
  const [custom, setCustom] = useState('')
  const [done, setDone] = useState<Appointment>()
  const first = forOthers ? 2 : 1
  const requested = parseDateTimeInput(custom)

  const submit = (start: number) => {
    const result = run((s) => book(s, user!.id, { patientId, type, start }))
    report(result)
    if (result.ok) {
      setDone(result.value)
      setSlot(undefined)
    }
  }

  if (done) {
    return (
      <Screen id="P-Confirm" reqs="R01, R20" title={tr('Appointment booked', 'Termin gebucht')}>
        <div className="success">
          <CircleCheck size={44} />
          <dl className="facts">
            <dt>{tr('Date', 'Datum')}</dt><dd>{formatDate(done.start, lang)}</dd>
            <dt>{tr('Time', 'Uhrzeit')}</dt><dd>{formatTime(done.start, lang)} ({done.durationMin} min)</dd>
            <dt>{tr('Type', 'Terminart')}</dt><dd>{TYPE_RULES[done.type].label[lang]}</dd>
            <dt>{tr('Booking number', 'Buchungsnummer')}</dt><dd>{done.bookingNo}</dd>
          </dl>
        </div>
        <p className="note"><Bell size={18} />{tr('E-mail reminders follow 48 hours and 3 hours before, if those times are still ahead.',
          'Erinnerungen folgen 48 Stunden und 3 Stunden vorher, sofern diese Zeitpunkte noch bevorstehen.')}</p>
        <div className="actions">
          <button className="primary" onClick={() => go(forOthers ? 'schedule' : 'mine')}>
            <CalendarCheck size={17} />{forOthers ? tr('Open schedule', 'Terminplan öffnen') : tr('See my appointments', 'Meine Termine ansehen')}
          </button>
          <button onClick={() => setDone(undefined)}><CalendarPlus size={17} />{tr('Book another', 'Weiteren Termin buchen')}</button>
        </div>
      </Screen>
    )
  }

  return (
    <Screen id="P-Book" reqs="R01" title={tr('Book an appointment', 'Termin buchen')}
      intro={forOthers ? tr('Book on behalf of a patient who phones or walks in.', 'Buchen Sie für Patienten am Telefon oder vor Ort.')
        : tr(`You can hold ${MAX_FUTURE} upcoming appointments, ${MAX_FUTURE_COUNSELLING} of them counselling.`,
          `Sie können ${MAX_FUTURE} zukünftige Termine haben, davon ${MAX_FUTURE_COUNSELLING} Beratung.`)}>
      {forOthers && (
        <Step number={1} title={tr('Who is it for?', 'Für wen?')}>
          <label className="field">
            {tr('Patient', 'Patient')}
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              {patients().map((p) => <option key={p.id} value={p.id}>{p.name} ({p.universityId})</option>)}
            </select>
          </label>
        </Step>
      )}
      <Step number={first} title={tr('What do you need?', 'Was benötigen Sie?')}>
        <fieldset className="types">
          <legend className="sr">{tr('Appointment type', 'Terminart')}</legend>
          {TYPES.map((key) => {
            const Icon = TYPE_ICONS[key]
            return (
              <label key={key} className={key === type ? 'type active' : 'type'}>
                <input type="radio" name="type" checked={key === type}
                  onChange={() => { setType(key); setSlot(undefined); setNotice(undefined) }} />
                <span className="type-icon"><Icon size={22} /></span>
                <span>
                  <b>{TYPE_RULES[key].label[lang]}</b>
                  <small>{TYPE_RULES[key].durationMin} min · {tr(`up to ${TYPE_RULES[key].windowDays} days ahead`, `bis ${TYPE_RULES[key].windowDays} Tage`)}</small>
                </span>
              </label>
            )
          })}
        </fieldset>
      </Step>

      <Step number={first + 1} title={tr('Choose a date and time', 'Datum und Uhrzeit wählen')}>
        <SlotPicker key={type} type={type} selected={slot} onSelect={setSlot} />
        <p className="hint">
          <button className="link" onClick={() => go('waitlist')}>
            <Hourglass size={15} />{tr('No suitable time? Join the waitlist', 'Kein passender Termin? Auf die Warteliste')}
          </button>
        </p>
        <details className="other-time">
          <summary>{tr('Request another time', 'Andere Zeit anfragen')}</summary>
          <p className="hint">
            {tr('The booking rules are checked. A refusal names the rule.', 'Die Buchungsregeln werden geprüft. Eine Ablehnung nennt die Regel.')}
            {' '}{tr('Current time', 'Aktuelle Zeit')}: {formatDate(state.now, lang)}, {formatTime(state.now, lang)}
          </p>
          <div className="actions">
            <DateTimeField testId="requested-time" label={tr('Requested time', 'Gewünschte Zeit')} value={custom}
              onChange={setCustom} onEnter={() => submit(requested!)} />
            <button disabled={requested === undefined} onClick={() => submit(requested!)}>{tr('Request', 'Anfragen')}</button>
          </div>
        </details>
      </Step>

      <Step number={first + 2} title={tr('Review and book', 'Prüfen und buchen')}>
        <div className="review">
          <dl className="facts" aria-live="polite">
            {forOthers && <><dt>{tr('Patient', 'Patient')}</dt><dd>{userById(patientId).name}</dd></>}
            <dt>{tr('Type', 'Terminart')}</dt><dd>{TYPE_RULES[type].label[lang]} ({TYPE_RULES[type].durationMin} min)</dd>
            <dt>{tr('When', 'Wann')}</dt>
            <dd>{slot ? `${formatDate(slot, lang)}, ${formatTime(slot, lang)}` : <span className="pending">{tr('Not chosen yet', 'Noch nicht gewählt')}</span>}</dd>
          </dl>
          <button className="primary big" disabled={!slot} onClick={() => submit(slot!)}>
            <CalendarCheck size={20} />
            {slot
              ? tr(`Book ${formatDate(slot, lang)}, ${formatTime(slot, lang)}`, `${formatDate(slot, lang)}, ${formatTime(slot, lang)} buchen`)
              : tr('Choose a time to continue', 'Bitte eine Zeit wählen')}
          </button>
        </div>
      </Step>
    </Screen>
  )
}

export function MyAppointmentsPage() {
  const { state, user, lang, tr, focusAppt, setFocusAppt, go } = useApp()
  const rows = visibleAppointments(state, user!.id)
  const [open, setOpen] = useState<{ id: string; mode: 'reschedule' | 'cancel' } | undefined>(
    focusAppt ? { id: focusAppt, mode: 'cancel' } : undefined,
  )
  const close = () => {
    setOpen(undefined)
    setFocusAppt(undefined)
  }
  const target = rows.find((a) => a.id === open?.id && a.status === 'booked' && state.now < a.start)
  const upcoming = (a: AppointmentView) => a.status === 'booked' && state.now < a.start + a.durationMin * MINUTE
  const groups = [
    [tr('Upcoming', 'Bevorstehend'), rows.filter(upcoming)],
    [tr('Past and cancelled', 'Vergangen und storniert'), rows.filter((a) => !upcoming(a))],
  ] as const

  const card = (a: AppointmentView) => {
    const Icon = TYPE_ICONS[a.type!]
    const changeable = a.status === 'booked' && state.now < a.start
    return (
      <li key={a.id} className={a.status === 'cancelled' ? 'card faded' : 'card'} data-booking={a.bookingNo}>
        <div className="card-body">
          <DateTile time={a.start} />
          <div className="card-text">
            <b>{formatDate(a.start, lang)}, {formatTime(a.start, lang)}</b>
            <p><Icon size={16} />{a.type && TYPE_RULES[a.type].label[lang]}</p>
            <p><UserRound size={16} />{a.clinician}</p>
            <small>{tr('Booking number', 'Buchungsnummer')} {a.bookingNo} · {a.durationMin} min</small>
          </div>
          <div className="card-status">
            <StatusBadge status={a.status} confirmed={a.confirmed} label={tr(...statusOf(a))} />
          </div>
        </div>
        {changeable && (
          <div className="card-actions">
            <button onClick={() => setOpen({ id: a.id, mode: 'reschedule' })}>
              <CalendarClock size={16} />{tr('Reschedule', 'Verschieben')}
            </button>
            <button className="danger-quiet" onClick={() => setOpen({ id: a.id, mode: 'cancel' })}>
              <CalendarX size={16} />{tr('Cancel', 'Stornieren')}
            </button>
          </div>
        )}
      </li>
    )
  }

  return (
    <>
      {target && open?.mode === 'cancel' && <CancelPanel appt={target} onClose={close} />}
      {target && open?.mode === 'reschedule' && <ReschedulePanel appt={target} onClose={close} />}
      {focusAppt && !target && (
        <p className="callout error" role="alert">
          {tr('This link does not belong to an appointment you can still cancel.',
            'Dieser Link gehört zu keinem Termin, den Sie noch stornieren können.')}
        </p>
      )}
      <Screen id="P-MyAppointments" reqs="R02, R23" title={tr('My appointments', 'Meine Termine')}
        intro={tr('You can reschedule or cancel until the start time.', 'Sie können bis zum Beginn verschieben oder stornieren.')}
        actions={<button className="primary" onClick={() => go('book')}><CalendarPlus size={17} />{tr('Book a new appointment', 'Neuen Termin buchen')}</button>}>
        {!rows.length && (
          <div className="empty">
            <CalendarPlus size={36} />
            <p><b>{tr('You have no appointments yet.', 'Sie haben noch keine Termine.')}</b></p>
            <p className="hint">{tr('Use “Book a new appointment” to choose a time.', 'Wählen Sie über „Neuen Termin buchen“ eine Zeit.')}</p>
          </div>
        )}
        {groups.filter(([, list]) => list.length).map(([label, list]) => (
          <section key={label} className="card-group">
            <h3>{label} <span className="count">{list.length}</span></h3>
            <ul className="cards">{list.map(card)}</ul>
          </section>
        ))}
      </Screen>
    </>
  )
}

/** SRS 2.6: a short patient help page in German and English. */
export function HelpPage() {
  const { tr } = useApp()
  return (
    <section className="screen prose">
      <h2>{tr('Help', 'Hilfe')}</h2>
      <h3><CalendarPlus size={18} />{tr('Booking', 'Buchen')}</h3>
      <p>{tr('The Health Center is open Monday to Friday, 08:00 to 16:00. You can book from 1 hour ahead: up to 14 days for a general or nurse appointment and 28 days for counselling. You can hold at most 2 future appointments, only 1 of them counselling.',
        'Das Gesundheitszentrum ist Montag bis Freitag von 08:00 bis 16:00 Uhr geöffnet. Buchen ist ab 1 Stunde im Voraus möglich: bis 14 Tage für Sprechstunde und Pflegetermin, bis 28 Tage für Beratung. Höchstens 2 zukünftige Termine, davon nur 1 Beratung.')}</p>
      <h3><CalendarClock size={18} />{tr('Changing or cancelling', 'Ändern oder stornieren')}</h3>
      <p>{tr('You can change or cancel until the start time. The freed time may be offered to someone on the waitlist.',
        'Änderungen und Stornierungen sind bis zum Beginn möglich. Die freie Zeit kann Wartenden angeboten werden.')}</p>
      <h3><Bell size={18} />{tr('Reminders', 'Erinnerungen')}</h3>
      <p>{tr('You get an e-mail 48 hours and 3 hours before. The 48-hour e-mail lets you confirm without signing in, or cancel after signing in.',
        'Sie erhalten eine E-Mail 48 Stunden und 3 Stunden vorher. In der ersten können Sie ohne Anmeldung bestätigen oder nach Anmeldung stornieren.')}</p>
      <h3><Hourglass size={18} />{tr('Waitlist', 'Warteliste')}</h3>
      <p>{tr('If no time is free in your dates, join the waitlist (at most 3 entries). A released time is held for 15 minutes and offered by e-mail. Press “Accept” and sign in to book it. Times starting in less than 2 hours are not offered.',
        'Ist in Ihrem Zeitraum nichts frei, tragen Sie sich in die Warteliste ein (höchstens 3 Einträge). Ein frei gewordener Termin wird 15 Minuten reserviert und per E-Mail angeboten. Zum Buchen „Annehmen“ drücken und anmelden. Termine in weniger als 2 Stunden werden nicht angeboten.')}</p>
    </section>
  )
}

/** SRS 2.6: privacy notice. */
export function PrivacyPage() {
  const { tr } = useApp()
  return (
    <section className="screen prose">
      <h2>{tr('Privacy notice', 'Datenschutzhinweis')}</h2>
      <p className="callout"><Info size={18} />{tr('Prototype text. The Data Protection Officer has not approved it.',
        'Prototyp-Text. Er wurde nicht vom Datenschutzbeauftragten freigegeben.')}</p>
      <h3><ShieldCheck size={18} />{tr('What is stored', 'Was gespeichert wird')}</h3>
      <p>{tr('Your bookings (time, type, clinician), your name, university ID and contact details, and your waitlist entries.',
        'Ihre Buchungen (Zeit, Art, behandelnde Person), Name, Universitäts-ID, Kontaktdaten und Ihre Wartelisteneinträge.')}</p>
      <h3><UserRound size={18} />{tr('Who can see it', 'Wer es sehen kann')}</h3>
      <p>{tr('You and reception see everything about your bookings. Clinicians see only their own appointments (the nurse: own nurse appointments and those of the paired physician), without your contact details or waitlist entries.',
        'Sie und der Empfang sehen alles zu Ihren Buchungen. Behandelnde sehen nur ihre eigenen Termine (die Pflegekraft: eigene Pflegetermine und die der zugeordneten Ärztin bzw. des Arztes), ohne Kontaktdaten und Wartelisteneinträge.')}</p>
      <h3><Clock3 size={18} />{tr('How long', 'Wie lange')}</h3>
      <p>{tr('A waitlist entry is deleted when you accept an offer, when you delete it, or when its dates have passed. How long other data is kept is still being decided.',
        'Ein Wartelisteneintrag wird gelöscht, wenn Sie ein Angebot annehmen, ihn löschen oder der Zeitraum vorbei ist. Die übrigen Fristen werden noch festgelegt.')}</p>
    </section>
  )
}

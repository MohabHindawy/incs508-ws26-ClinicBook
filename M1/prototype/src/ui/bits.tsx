// Small building blocks shared by the screens.
import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { BadgeCheck, CalendarCheck, CalendarClock, CalendarX, CircleAlert, HeartPulse, MessagesSquare, Stethoscope } from 'lucide-react'
import type { AppointmentView } from '../domain/access.ts'
import { parseDateTimeInput } from '../domain/dates.ts'
import type { ApptType, Role, Text } from '../domain/model.ts'

export const ROLE_NAMES: Record<Role, Text> = {
  patient: { en: 'Patient', de: 'Patient' },
  receptionist: { en: 'Reception', de: 'Empfang' },
  physician: { en: 'General physician', de: 'Allgemeinmedizin' },
  nurse: { en: 'Nurse', de: 'Pflege' },
  psychologist: { en: 'Psychologist', de: 'Psychologie' },
}

export const TYPE_ICONS: Record<ApptType, typeof Stethoscope> = {
  general: Stethoscope,
  nurse: HeartPulse,
  counselling: MessagesSquare,
}

/** Initials in a circle. Decoration only: the name is always written next to it. */
export function Avatar({ name }: { name: string }) {
  const words = name.replace(/\(.*\)/, '').split(' ').filter((w) => !/^(Dr\.|Ms\.|Nurse)$/.test(w) && w)
  return <span className="avatar" aria-hidden="true">{words.slice(0, 2).map((w) => w[0]).join('')}</span>
}

const STATUS_ICONS: Record<AppointmentView['status'], typeof Stethoscope> = {
  booked: CalendarClock, scheduled: CalendarClock, cancelled: CalendarX, arrived: CalendarCheck, 'no-show': CircleAlert,
}

/** A status is told by icon and word, never by colour alone. */
export function StatusBadge({ status, confirmed, label }: {
  status: AppointmentView['status']; confirmed?: boolean; label: string
}) {
  const Icon = status === 'booked' && confirmed ? BadgeCheck : STATUS_ICONS[status]
  return <span className={`badge ${status}`}><Icon size={14} />{label}</span>
}

/** One numbered stage of a task that really is done in order. */
export function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="step">
      <header>
        <span className="step-number" aria-hidden="true">{number}</span>
        <h3>{title}</h3>
      </header>
      <div className="step-body">{children}</div>
    </section>
  )
}

/** A titled group of related controls. */
export function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="group">
      <h3>{title}</h3>
      {hint && <p className="hint">{hint}</p>}
      {children}
    </section>
  )
}

/** A date and time typed as DD/MM/YYYY HH:MM. Enter submits when the text is a real date. */
export function DateTimeField({ label, value, onChange, onEnter, testId }: {
  label: string; value: string; onChange: (text: string) => void; onEnter?: () => void; testId?: string
}) {
  const [left, setLeft] = useState(false)
  const errorId = useId()
  const wrong = left && value.trim() !== '' && parseDateTimeInput(value) === undefined
  return (
    <span className="date-field">
      <input type="text" aria-label={label} data-testid={testId} placeholder="DD/MM/YYYY HH:MM" autoComplete="off"
        spellCheck={false} value={value} aria-invalid={wrong} aria-describedby={wrong ? errorId : undefined}
        onChange={(e) => { setLeft(false); onChange(e.target.value) }} onBlur={() => setLeft(true)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          if (parseDateTimeInput(value) === undefined) setLeft(true)
          else onEnter?.()
        }} />
      {wrong && <span id={errorId} className="field-error">Use day/month/year and a 24-hour time, for example 22/12/2026 10:00.</span>}
    </span>
  )
}

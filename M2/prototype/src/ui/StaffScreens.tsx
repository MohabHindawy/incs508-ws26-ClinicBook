import { useState } from 'react'
import { CalendarClock, CalendarPlus, CalendarX, ClipboardList, Eye, Hourglass } from 'lucide-react'
import { canDo, visibleAppointments, visibleHolds } from '../domain/access.ts'
import type { AppointmentView, HoldView } from '../domain/access.ts'
import { formatDate, formatTime } from '../domain/messages.ts'
import { TYPE_RULES, userById } from '../domain/model.ts'
import { startOfDay } from '../domain/slots.ts'
import { StatusBadge } from './bits.tsx'
import { Screen, useApp } from './context.tsx'
import { CancelPanel, ReschedulePanel, statusOf } from './shared.tsx'

export function SchedulePage() {
  const { state, user, lang, tr, go } = useApp()
  const viewer = user!
  const rows = visibleAppointments(state, viewer.id)
  const holds = visibleHolds(state, viewer.id)
  const [open, setOpen] = useState<{ id: string; mode: 'reschedule' | 'cancel' }>()
  const target = rows.find((a) => a.id === open?.id && a.status !== 'cancelled' && state.now < a.start)
  const days = [...new Set([...rows, ...holds].map((a) => startOfDay(a.start)))].sort((a, b) => a - b)
  const today = startOfDay(state.now)
  const reception = viewer.role === 'receptionist'

  // What this role is looking at, in one sentence (BR-01).
  const scope = reception
    ? tr('All appointments. You can book, change, cancel and manage the waitlist.', 'Alle Termine. Sie können buchen, ändern, stornieren und die Warteliste pflegen.')
    : viewer.role === 'nurse'
      ? `${tr('Read only. Shows your own nurse appointments and the paired physician: ', 'Nur Lesen. Zeigt eigene Pflegetermine und die zugeordnete Person: ')}${viewer.pairedWith?.map((id) => userById(id).name).join(', ')}`
      : tr('Your own appointments. You can reschedule or cancel them.', 'Ihre eigenen Termine. Sie können sie verschieben oder stornieren.')

  const actions = (a: AppointmentView) => {
    const record = { patientId: a.patientId ?? '', clinicianId: a.clinicianId }
    const future = a.status !== 'cancelled' && state.now < a.start
    const canMove = future && canDo(viewer, 'reschedule', record)
    const canStop = future && canDo(viewer, 'cancel', record)
    if (!canMove && !canStop) return null
    return (
      <div className="row-actions">
        <div className="button-group" role="group" aria-label={tr(`Change ${a.bookingNo}`, `${a.bookingNo} ändern`)}>
          {canMove && (
            <button onClick={() => setOpen({ id: a.id, mode: 'reschedule' })}>
              <CalendarClock size={15} />{tr('Reschedule', 'Verschieben')}
            </button>
          )}
          {canStop && (
            <button className="danger-quiet" onClick={() => setOpen({ id: a.id, mode: 'cancel' })}>
              <CalendarX size={15} />{tr('Cancel', 'Stornieren')}
            </button>
          )}
        </div>
      </div>
    )
  }

  const time = (item: { start: number; durationMin: number }) => (
    <td><b className="time-big">{formatTime(item.start, lang)}</b><small className="sub">{item.durationMin} min</small></td>
  )

  const appointment = (a: AppointmentView) => (
    <tr key={a.id} className={a.status === 'cancelled' ? 'muted' : undefined}>
      {time(a)}
      {/* A cell shows only the fields this role actually received (BR-01). */}
      <td>
        <b>{a.patientName}</b>
        <small className="sub">{a.universityId}</small>
        {a.patientContact?.split(' · ').map((line) => <small className="sub" key={line}>{line}</small>)}
      </td>
      <td>
        {a.type && TYPE_RULES[a.type].label[lang]}
        {a.counselling && <span className="badge counselling">{tr('Counselling', 'Beratung')}</span>}
        <small className="sub">{a.clinician}</small>
        <small className="sub nowrap">{a.bookingNo}</small>
      </td>
      <td><StatusBadge status={a.status} confirmed={a.confirmed} label={tr(...statusOf(a))} /></td>
      <td>{actions(a)}</td>
    </tr>
  )

  // R18: a held slot is taken. Only a role that may see waitlist entries learns for whom.
  const held = (h: HoldView) => (
    <tr key={h.id}>
      {time(h)}
      <td><b>{h.patientName}</b></td>
      <td>
        {h.type && TYPE_RULES[h.type].label[lang]}
        <small className="sub">{h.clinician}</small>
        <small className="sub nowrap">{h.bookingNo}</small>
      </td>
      <td>
        <span className="badge held">
          <Hourglass size={14} />{tr('Held', 'Reserviert')}{h.expiresAt && ` ${tr('until', 'bis')} ${formatTime(h.expiresAt, lang)}`}
        </span>
      </td>
      <td />
    </tr>
  )

  return (
    <>
      {target && open?.mode === 'cancel' && <CancelPanel key={target.id} appt={target} onClose={() => setOpen(undefined)} />}
      {target && open?.mode === 'reschedule' && <ReschedulePanel key={target.id} appt={target} onClose={() => setOpen(undefined)} />}
      <Screen id="P-Schedule" reqs="R07" title={tr(`Schedule for ${viewer.name}`, `Terminplan für ${viewer.name}`)}
        actions={reception && (
          // The menu's "Book for a patient" is repeated here as the page's main action.
          <button className="primary" onClick={() => go('book')}><CalendarPlus size={17} />{tr('New booking', 'Neue Buchung')}</button>
        )}>
        <p className="note"><Eye size={18} />{scope}</p>
        {!days.length && (
          <div className="empty"><ClipboardList size={36} /><p>{tr('No appointments to show.', 'Keine Termine.')}</p></div>
        )}
        {days.map((day) => {
          const ofDay = [
            ...rows.filter((a) => startOfDay(a.start) === day).map((a) => ({ start: a.start, row: appointment(a) })),
            ...holds.filter((h) => startOfDay(h.start) === day).map((h) => ({ start: h.start, row: held(h) })),
          ].sort((a, b) => a.start - b.start)
          return (
            <section key={day} className="day-block">
              <header>
                <h3>{formatDate(day, lang)}</h3>
                {day === today && <span className="badge today">{tr('Today', 'Heute')}</span>}
                <span className="count">{ofDay.length}</span>
              </header>
              <div className="table-wrap">
                <table className="schedule">
                  <thead>
                    <tr>
                      <th>{tr('Time', 'Zeit')}</th>
                      <th>{tr('Patient', 'Patient')}</th>
                      <th>{tr('Appointment', 'Termin')}</th>
                      <th>{tr('Status', 'Status')}</th>
                      <th>{tr('Actions', 'Aktionen')}</th>
                    </tr>
                  </thead>
                  <tbody>{ofDay.map((item) => item.row)}</tbody>
                </table>
              </div>
            </section>
          )
        })}
      </Screen>
    </>
  )
}

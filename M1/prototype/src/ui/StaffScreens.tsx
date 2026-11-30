import { useState } from 'react'
import { CalendarClock, CalendarPlus, CalendarX, ClipboardList, Eye, UserCheck } from 'lucide-react'
import { canDo, visibleAppointments, visibleHistory } from '../domain/access.ts'
import type { AppointmentView } from '../domain/access.ts'
import { markArrival } from '../domain/booking.ts'
import { formatDate, formatTime } from '../domain/messages.ts'
import { TYPE_RULES, userById } from '../domain/model.ts'
import { addDays, startOfDay } from '../domain/slots.ts'
import { Avatar, StatusBadge } from './bits.tsx'
import { Screen, Trace, useApp } from './context.tsx'
import { CancelPanel, ReschedulePanel, statusOf } from './shared.tsx'

export function SchedulePage() {
  const { state, run, user, lang, tr, report, go } = useApp()
  const viewer = user!
  const rows = visibleAppointments(state, viewer.id)
  const history = visibleHistory(state, viewer.id)
  const [open, setOpen] = useState<{ id: string; mode: 'reschedule' | 'cancel' }>()
  const target = rows.find((a) => a.id === open?.id && a.status !== 'cancelled' && state.now < a.start)
  const days = [...new Set(rows.map((a) => startOfDay(a.start)))]
  const today = startOfDay(state.now)
  const reception = viewer.role === 'receptionist'

  // What this role is looking at, in one sentence (BR-01).
  const scope = reception
    ? tr('All appointments. You can book, change, cancel and mark arrivals.', 'Alle Termine. Sie können buchen, ändern, stornieren und Ankünfte vermerken.')
    : viewer.role === 'nurse'
      ? `${tr('Read only. Shows your own nurse appointments and the paired physician: ', 'Nur Lesen. Zeigt eigene Pflegetermine und die zugeordnete Person: ')}${viewer.pairedWith?.map((id) => userById(id).name).join(', ')}`
      : tr('Your own appointments. You can reschedule or cancel them.', 'Ihre eigenen Termine. Sie können sie verschieben oder stornieren.')

  const actions = (a: AppointmentView) => {
    const record = { patientId: a.patientId ?? '', clinicianId: a.clinicianId }
    const future = a.status !== 'cancelled' && a.status !== 'arrived' && a.status !== 'no-show' && state.now < a.start
    const arrivable = reception && (a.status === 'no-show' || (a.status === 'booked' && a.start < addDays(today, 1)))
    const canMove = future && canDo(viewer, 'reschedule', record)
    const canStop = future && canDo(viewer, 'cancel', record)
    return (
      <div className="row-actions">
        {arrivable && (
          <button className="primary" data-screen="P-MarkArrival" onClick={() => report(run((s) => markArrival(s, viewer.id, a.id)),
            tr(`${a.bookingNo}: arrival marked.`, `${a.bookingNo}: Ankunft vermerkt.`))}>
            <UserCheck size={16} />{tr('Mark arrival', 'Ankunft vermerken')}
          </button>
        )}
        {(canMove || canStop) && (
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
        )}
      </div>
    )
  }

  return (
    <>
      {target && open?.mode === 'cancel' && <CancelPanel key={target.id} appt={target} onClose={() => setOpen(undefined)} />}
      {target && open?.mode === 'reschedule' && <ReschedulePanel key={target.id} appt={target} onClose={() => setOpen(undefined)} />}
      <Screen id="P-Schedule" reqs="R07, R10" title={tr(`Schedule for ${viewer.name}`, `Terminplan für ${viewer.name}`)}
        actions={reception && (
          // The menu's "Book for a patient" is repeated here as the page's main action.
          <button className="primary" onClick={() => go('book')}><CalendarPlus size={17} />{tr('New booking', 'Neue Buchung')}</button>
        )}>
        <p className="note"><Eye size={18} />{scope}</p>
        {!rows.length && (
          <div className="empty"><ClipboardList size={36} /><p>{tr('No appointments to show.', 'Keine Termine.')}</p></div>
        )}
        {days.map((day) => {
          const ofDay = rows.filter((a) => startOfDay(a.start) === day)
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
                  <tbody>
                    {ofDay.map((a) => (
                      <tr key={a.id} className={a.status === 'cancelled' ? 'muted' : undefined}>
                        <td><b className="time-big">{formatTime(a.start, lang)}</b><small className="sub">{a.durationMin} min</small></td>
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
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )
        })}
        {reception && (
          <p className="hint">
            {tr('A no-show can be corrected with “Mark arrival” until 23:59 on the appointment day.',
              'Ein versäumter Termin kann bis 23:59 Uhr am Termintag mit „Ankunft vermerken“ korrigiert werden.')}{' '}
            <Trace id="P-MarkArrival" reqs="R11" />
          </p>
        )}
      </Screen>
      {reception && (
        <section className="screen">
          <h2>{tr('Attendance history', 'Anwesenheitsverlauf')}</h2>
          {!history.length && <p className="hint">{tr('Nothing recorded.', 'Nichts vermerkt.')}</p>}
          <ul className="list">
            {history.map((h) => (
              <li key={h.id}>
                <span className="person-line">
                  <Avatar name={userById(h.patientId).name} />
                  <span><b>{userById(h.patientId).name}</b><small className="sub">{formatDate(h.apptStart, lang)}, {formatTime(h.apptStart, lang)}</small></span>
                </span>
                <StatusBadge status="no-show"
                  label={h.kind === 'no-show' ? tr('No-show', 'Nicht erschienen') : tr('Late cancellation', 'Späte Absage')} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

// Pieces used by both patient and staff screens.
import { useEffect, useState } from 'react'
import { CalendarCheck, CalendarX, TriangleAlert } from 'lucide-react'
import { slotView } from '../domain/access.ts'
import type { AppointmentView, SlotView } from '../domain/access.ts'
import { cancel, isLateNow, reschedule } from '../domain/booking.ts'
import { formatDate, formatTime } from '../domain/messages.ts'
import { TYPE_RULES } from '../domain/model.ts'
import type { ApptType, Lang } from '../domain/model.ts'
import { addDays, inWindow, isWeekday, startOfDay } from '../domain/slots.ts'
import { Modal, NOTICE_MS, Screen, useApp } from './context.tsx'

/** Appendix B: a booked appointment the patient has confirmed is shown as "Confirmed". */
export const statusOf = (a: AppointmentView): [string, string] =>
  a.status === 'booked' && a.confirmed ? ['Confirmed', 'Bestätigt'] : STATUS[a.status]

const STATUS: Record<AppointmentView['status'], [string, string]> = {
  booked: ['Booked', 'Gebucht'],
  scheduled: ['Scheduled', 'Geplant'],
  cancelled: ['Cancelled', 'Storniert'],
  arrived: ['Arrived', 'Erschienen'],
  'no-show': ['No-show', 'Nicht erschienen'],
}

const dayPart = (time: number, lang: Lang, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', options).format(time)

/** A calendar-page view of a date. The full date is always written next to it. */
export function DateTile({ time }: { time: number }) {
  const { lang } = useApp()
  return (
    <span className="date-tile" aria-hidden="true">
      <small>{dayPart(time, lang, { month: 'short' })}</small>
      <b>{dayPart(time, lang, { day: 'numeric' })}</b>
      <small>{dayPart(time, lang, { weekday: 'short' })}</small>
    </span>
  )
}

/** The Monday of the week a day belongs to. */
const mondayOf = (day: number) => addDays(day, -((new Date(day).getDay() + 6) % 7))

/** A small calendar and the times of one day. Taken times show nothing except that they are taken. */
export function SlotPicker({ type, selected, onSelect, ignoreApptId, currentStart }: {
  type: ApptType; selected?: number; onSelect: (start?: number) => void; ignoreApptId?: string
  /** When rescheduling: the time the appointment has now. */
  currentStart?: number
}) {
  const { state, user, lang, tr } = useApp()
  const today = startOfDay(state.now)
  const days = Array.from({ length: TYPE_RULES[type].windowDays + 1 }, (_, i) => addDays(today, i)).filter(isWeekday)
  const slotsOf = (day: number) => slotView(state, user!.id, type, day, ignoreApptId).filter((s) => inWindow(type, s.start, state.now))
  const open = days.filter((day) => slotsOf(day).length > 0)
  const [chosenDay, setDay] = useState<number | undefined>(currentStart ? startOfDay(currentStart) : undefined)
  const day = chosenDay && open.includes(chosenDay) ? chosenDay : open[0]
  const slots = day ? slotsOf(day) : []
  const weeks = [...new Set(open.map(mondayOf))]
  const halves: [string, SlotView[]][] = [
    [tr('Morning', 'Vormittag'), slots.filter((s) => new Date(s.start).getHours() < 12)],
    [tr('Afternoon', 'Nachmittag'), slots.filter((s) => new Date(s.start).getHours() >= 12)],
  ]

  return (
    <div data-screen="P-Slots" className="picker">
      <div className="calendar" role="group" aria-label={tr('Day', 'Tag')}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="weekday" aria-hidden="true">{dayPart(addDays(mondayOf(today), i), lang, { weekday: 'short' })}</span>
        ))}
        {weeks.flatMap((monday) => [0, 1, 2, 3, 4].map((i) => {
          const d = addDays(monday, i)
          if (!open.includes(d)) return <span key={d} />
          return (
            <button key={d} className={d === day ? 'day active' : 'day'} aria-pressed={d === day}
              aria-label={formatDate(d, lang)} onClick={() => { setDay(d); onSelect(undefined) }}>
              <b>{dayPart(d, lang, { day: 'numeric' })}</b>
              <small>{dayPart(d, lang, { month: 'short' })}</small>
            </button>
          )
        }))}
      </div>
      <div>
        <h4>{day ? formatDate(day, lang) : tr('No days available', 'Keine Tage verfügbar')}</h4>
        {halves.filter(([, list]) => list.length).map(([label, list]) => (
          <div key={label}>
            <p className="hint">{label}</p>
            <div className="times">
              {list.map((slot) => (
                <button key={slot.start} disabled={slot.status === 'taken' || slot.start === currentStart}
                  className={slot.start === currentStart ? 'time current' : slot.start === selected ? 'time active' : 'time'}
                  aria-pressed={slot.start === selected}
                  aria-label={`${formatTime(slot.start, lang)} ${slot.start === currentStart ? tr('current time', 'aktuelle Zeit')
                    : slot.status === 'free' ? tr('free', 'frei') : tr('taken', 'belegt')}`}
                  onClick={() => onSelect(slot.start)}>
                  {formatTime(slot.start, lang)}
                </button>
              ))}
            </div>
          </div>
        ))}
        {slots.some((s) => s.status === 'taken') && (
          <p className="hint">{tr('Crossed-out times are taken.', 'Durchgestrichene Zeiten sind belegt.')}</p>
        )}
        <span className="trace">P-Slots · R01</span>
      </div>
    </div>
  )
}

export function ReschedulePanel({ appt, onClose }: { appt: AppointmentView; onClose: () => void }) {
  const { state, run, user, lang, tr, setNotice } = useApp()
  const [slot, setSlot] = useState<number>()
  const [error, setError] = useState<string>()
  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(undefined), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [error])
  const type = appt.type!
  return (
    <Modal onClose={onClose} className="wide">
      <Screen id="P-Reschedule" reqs="R02" title={tr(`Reschedule ${appt.bookingNo}`, `${appt.bookingNo} verschieben`)}>
        <p>
          {tr('Now', 'Jetzt')}: <b>{formatDate(appt.start, lang)}, {formatTime(appt.start, lang)}</b> · {TYPE_RULES[type].label[lang]}
        </p>
        {isLateNow(state, user!.id, appt) && <LateWarning />}
        <SlotPicker type={type} selected={slot} onSelect={setSlot} ignoreApptId={appt.id} currentStart={appt.start} />
        {error && <p className="callout error" role="alert">{error}</p>}
        <div className="actions end">
          <button onClick={onClose}>{tr('Keep current time', 'Zeit behalten')}</button>
          <button className="primary" disabled={!slot} onClick={() => {
            const result = run((s) => reschedule(s, user!.id, appt.id, slot!))
            if (!result.ok) {
              setError(result.message[lang])
              return
            }
            const { bookingNo, start } = result.value
            setNotice({
              tone: 'ok',
              text: tr(`Rescheduled. ${bookingNo} is now on ${formatDate(start, lang)} at ${formatTime(start, lang)}.`,
                `Verschoben. ${bookingNo} ist jetzt am ${formatDate(start, lang)} um ${formatTime(start, lang)}.`),
            })
            onClose()
          }}>
            <CalendarCheck size={17} />
            {slot
              ? tr(`Move to ${formatTime(slot, lang)}, ${formatDate(slot, lang)}`, `Auf ${formatDate(slot, lang)}, ${formatTime(slot, lang)} verschieben`)
              : tr('Choose a new time', 'Neue Zeit wählen')}
          </button>
        </div>
      </Screen>
    </Modal>
  )
}

export function CancelPanel({ appt, onClose }: { appt: AppointmentView; onClose: () => void }) {
  const { state, run, user, lang, tr, report } = useApp()
  return (
    <Modal onClose={onClose}>
      <Screen id="P-CancelConfirm" reqs="R02" title={tr('Cancel this appointment?', 'Diesen Termin stornieren?')}>
        <p><b>{formatDate(appt.start, lang)}, {formatTime(appt.start, lang)}</b> · {appt.bookingNo}</p>
        {isLateNow(state, user!.id, appt) && <LateWarning />}
        <div className="actions end">
          <button onClick={onClose}>{tr('Keep appointment', 'Termin behalten')}</button>
          <button className="danger" onClick={() => {
            report(run((s) => cancel(s, user!.id, appt.id)),
              tr('Cancelled. The slot is free again.', 'Storniert. Der Termin ist wieder frei.'))
            onClose()
          }}><CalendarX size={17} />{tr('Yes, cancel it', 'Ja, stornieren')}</button>
        </div>
      </Screen>
    </Modal>
  )
}

function LateWarning() {
  const { tr } = useApp()
  return (
    <p className="callout">
      <TriangleAlert size={20} />
      {tr('The appointment starts in 3 hours or less. This change will be recorded as a late cancellation. You can still make it.',
        'Der Termin beginnt in höchstens 3 Stunden. Diese Änderung wird als späte Absage vermerkt. Sie ist trotzdem möglich.')}
    </p>
  )
}

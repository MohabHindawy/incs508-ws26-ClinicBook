// BR-07 slot grid, booking window and double-booking checks.
import { DAY, fail, MAX_FUTURE, MAX_FUTURE_COUNSELLING, MIN_LEAD, MINUTE, TYPE_RULES, USERS } from './model.ts'
import type { ApptType, Result, State, User } from './model.ts'

export function startOfDay(time: number): number {
  const d = new Date(time)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export function addDays(day: number, count: number): number {
  const d = new Date(day)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + count).getTime()
}

export const isWeekday = (time: number) => ![0, 6].includes(new Date(time).getDay())

export function slotStarts(type: ApptType, day: number): number[] {
  if (!isWeekday(day)) return []
  const { firstStart, lastStart, step } = TYPE_RULES[type]
  const base = startOfDay(day)
  const starts: number[] = []
  for (let minute = firstStart; minute <= lastStart; minute += step) starts.push(base + minute * MINUTE)
  return starts
}

export const isOnGrid = (type: ApptType, start: number) => slotStarts(type, start).includes(start)

export function inWindow(type: ApptType, start: number, now: number): boolean {
  const lead = start - now
  return lead >= MIN_LEAD && lead <= TYPE_RULES[type].windowDays * DAY
}

export const providersFor = (type: ApptType): User[] => USERS.filter((u) => u.role === TYPE_RULES[type].providerRole)

export const overlaps = (aStart: number, aMin: number, bStart: number, bMin: number) =>
  aStart < bStart + bMin * MINUTE && bStart < aStart + aMin * MINUTE

/** A slot is taken by an appointment, by an active hold (R18) or by a MediDesk block. */
export function isTaken(state: State, clinicianId: string, start: number, durationMin: number, ignoreId?: string): boolean {
  const clashes = (o: { clinicianId: string; start: number; durationMin: number }) =>
    o.clinicianId === clinicianId && overlaps(o.start, o.durationMin, start, durationMin)
  return state.appointments.some((a) => a.id !== ignoreId && a.status !== 'cancelled' && clashes(a))
    || state.holds.some((h) => h.id !== ignoreId && h.status === 'active' && clashes(h))
    || state.blocks.some(clashes)
}

/** Start times of one type that can be booked now, from one day to another (inclusive). */
export function freeSlots(state: State, type: ApptType, from: number, to: number): number[] {
  const found: number[] = []
  const { durationMin } = TYPE_RULES[type]
  for (let day = startOfDay(from); day <= to; day = addDays(day, 1)) {
    found.push(...slotStarts(type, day).filter((start) => inWindow(type, start, state.now)
      && providersFor(type).some((p) => !isTaken(state, p.id, start, durationMin))))
  }
  return found
}

/** BR-07 per-patient limit: the refusal for one more appointment of this type, or nothing. */
export function limitFailure(state: State, patientId: string, type: ApptType): Result<never> | undefined {
  const future = state.appointments.filter((a) => a.patientId === patientId && a.status !== 'cancelled' && a.start > state.now)
  if (type === 'counselling' && future.filter((a) => a.type === 'counselling').length >= MAX_FUTURE_COUNSELLING) {
    return fail('LIMIT_COUNSELLING', `BR-07 limit: only ${MAX_FUTURE_COUNSELLING} future counselling appointment is allowed.`,
      `BR-07 Begrenzung: Nur ${MAX_FUTURE_COUNSELLING} zukünftiger Beratungstermin ist erlaubt.`)
  }
  if (future.length >= MAX_FUTURE) {
    return fail('LIMIT_FUTURE', `BR-07 limit: at most ${MAX_FUTURE} future appointments at a time.`,
      `BR-07 Begrenzung: Höchstens ${MAX_FUTURE} zukünftige Termine gleichzeitig.`)
  }
  return undefined
}

// BR-07 slot grid, booking window and double-booking checks.
import { DAY, MIN_LEAD, MINUTE, TYPE_RULES, USERS } from './model.ts'
import type { ApptType, State, User } from './model.ts'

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

export function isTaken(state: State, clinicianId: string, start: number, durationMin: number, ignoreApptId?: string): boolean {
  const busy = state.appointments.some((a) => a.id !== ignoreApptId && a.status !== 'cancelled'
    && a.clinicianId === clinicianId && overlaps(a.start, a.durationMin, start, durationMin))
  return busy || state.blocks.some((b) => b.clinicianId === clinicianId && overlaps(b.start, b.durationMin, start, durationMin))
}

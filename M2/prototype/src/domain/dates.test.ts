import { describe, expect, it } from 'vitest'
import { formatDateTimeInput, parseDateTimeInput } from './dates.ts'

describe('day, month, year date entry', () => {
  const noon = new Date(2026, 11, 7, 12, 5).getTime()

  it('writes the day first', () => {
    expect(formatDateTimeInput(noon)).toBe('07/12/2026 12:05')
  })

  it('reads the day first, with or without leading zeros and extra spaces', () => {
    expect(parseDateTimeInput('07/12/2026 12:05')).toBe(noon)
    expect(parseDateTimeInput('  7/12/2026  12:05 ')).toBe(noon)
  })

  it('rejects month-first text, impossible dates, impossible times and unfinished text', () => {
    for (const text of ['12/22/2026 10:00', '31/02/2026 10:00', '07/12/2026 24:00', '07/12/2026 10:61', '07/12/2026', '2026-12-07 10:00', '']) {
      expect(parseDateTimeInput(text), text).toBeUndefined()
    }
  })
})

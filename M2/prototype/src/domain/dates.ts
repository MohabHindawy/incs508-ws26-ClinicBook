// Date entry as day/month/year with a 24-hour time. The browser's own date boxes follow the
// computer's region settings and cannot be forced into this order, so the app reads the text itself.

const pad = (n: number) => String(n).padStart(2, '0')

export function formatDateTimeInput(time: number): string {
  const d = new Date(time)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Returns the time, or undefined when the text is not a real day/month/year date and time. */
export function parseDateTimeInput(text: string): number | undefined {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!match) return undefined
  const [day, month, year, hour, minute] = match.slice(1).map(Number)
  const date = new Date(year, month - 1, day, hour, minute)
  // Date silently rolls 31/02 over into March, so check that nothing moved.
  const unchanged = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    && date.getHours() === hour && date.getMinutes() === minute
  return unchanged ? date.getTime() : undefined
}

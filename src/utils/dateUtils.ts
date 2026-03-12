import type { TimeEntry } from '../types/DataverseTypes'

/**
 * Returns the ISO week start (Monday) for a given date.
 * Does NOT use toISOString() to avoid UTC timezone shifts.
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay() // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const shift = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + shift)
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Returns YYYY-MM-DD string using local date parts.
 * Does NOT use toISOString() which converts to UTC and can shift dates in non-UTC timezones.
 */
export function toDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Returns an array of 7 YYYY-MM-DD strings starting from the given weekStart date.
 */
export function getWeekDays(weekStart: Date): string[] {
  const days: string[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    days.push(toDateString(d))
  }
  return days
}

/**
 * Returns all Monday week-starts that cover the given month.
 * yearMonth format: 'YYYY-MM'
 */
export function getMonthWeeks(yearMonth: string): Date[] {
  const [year, month] = yearMonth.split('-').map(Number)
  const firstDay = new Date(year, month - 1, 1)
  const lastDay = new Date(year, month, 0) // last day of month

  const weeks: Date[] = []
  let cursor = getWeekStart(firstDay)

  while (cursor <= lastDay) {
    weeks.push(new Date(cursor))
    cursor = new Date(cursor)
    cursor.setDate(cursor.getDate() + 7)
  }

  return weeks
}

/**
 * Groups time entries by their date (YYYY-MM-DD), stripping any time component.
 */
export function bucketByDay(entries: TimeEntry[]): Map<string, TimeEntry[]> {
  const map = new Map<string, TimeEntry[]>()
  for (const entry of entries) {
    const dateKey = entry.date.split('T')[0]
    const existing = map.get(dateKey) ?? []
    existing.push(entry)
    map.set(dateKey, existing)
  }
  return map
}

/**
 * Formats a week as "Mar 9 - Mar 15, 2026" style string.
 */
export function formatWeekRange(weekStart: Date): string {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)

  const fmtMonthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
  const fmtYear = new Intl.DateTimeFormat('en-US', { year: 'numeric' })

  return `${fmtMonthDay.format(weekStart)} - ${fmtMonthDay.format(weekEnd)}, ${fmtYear.format(weekEnd)}`
}

/**
 * Formats a date as short readable string like "Mon 3/9".
 */
export function formatDate(date: Date): string {
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date)
  const monthDay = new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric' }).format(date)
  return `${weekday} ${monthDay}`
}

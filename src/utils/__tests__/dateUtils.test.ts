import { describe, it, expect } from 'vitest'
import {
  getWeekStart,
  toDateString,
  getWeekDays,
  getMonthWeeks,
  bucketByDay,
  formatWeekRange,
  formatDate,
} from '../dateUtils'
import type { TimeEntry } from '../../types/DataverseTypes'

describe('getWeekStart', () => {
  it('returns Monday for a Thursday', () => {
    const result = getWeekStart(new Date('2026-03-12')) // Thursday
    expect(toDateString(result)).toBe('2026-03-09')
  })

  it('returns Monday for a Monday (already Monday)', () => {
    const result = getWeekStart(new Date('2026-03-09')) // Monday
    expect(toDateString(result)).toBe('2026-03-09')
  })

  it('returns Monday for a Sunday', () => {
    const result = getWeekStart(new Date('2026-03-15')) // Sunday
    expect(toDateString(result)).toBe('2026-03-09')
  })

  it('returns Monday for a Saturday', () => {
    const result = getWeekStart(new Date('2026-03-14')) // Saturday
    expect(toDateString(result)).toBe('2026-03-09')
  })

  it('zeroes out time component', () => {
    const result = getWeekStart(new Date('2026-03-12T15:30:00'))
    expect(result.getHours()).toBe(0)
    expect(result.getMinutes()).toBe(0)
    expect(result.getSeconds()).toBe(0)
  })
})

describe('toDateString', () => {
  it('returns YYYY-MM-DD for a date', () => {
    expect(toDateString(new Date(2026, 2, 12))).toBe('2026-03-12')
  })

  it('pads single-digit month and day', () => {
    expect(toDateString(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('does not shift date due to UTC conversion', () => {
    // new Date(2026, 2, 1) is local midnight — must not shift to Feb 28
    expect(toDateString(new Date(2026, 2, 1))).toBe('2026-03-01')
  })
})

describe('getWeekDays', () => {
  it('returns 7 strings starting from weekStart', () => {
    const days = getWeekDays(new Date('2026-03-09'))
    expect(days).toHaveLength(7)
    expect(days[0]).toBe('2026-03-09')
    expect(days[6]).toBe('2026-03-15')
  })

  it('returns consecutive days', () => {
    const days = getWeekDays(new Date('2026-03-09'))
    expect(days[1]).toBe('2026-03-10')
    expect(days[2]).toBe('2026-03-11')
  })
})

describe('getMonthWeeks', () => {
  it('returns week-start Mondays covering all days of March 2026', () => {
    const weeks = getMonthWeeks('2026-03')
    // March 1 is Sunday -> week starts 2026-02-23
    // March 31 is Tuesday -> last week starts 2026-03-30
    const dateStrings = weeks.map(toDateString)
    // All must be Mondays (day = 1)
    weeks.forEach((w) => {
      expect(w.getDay()).toBe(1)
    })
    // First week must cover March 1
    expect(dateStrings[0]).toBe('2026-02-23')
    // Must cover March 31
    const lastWeek = weeks[weeks.length - 1]
    const lastWeekDays = getWeekDays(lastWeek)
    expect(lastWeekDays.some((d) => d === '2026-03-31')).toBe(true)
  })

  it('returns correct weeks for February 2026', () => {
    const weeks = getMonthWeeks('2026-02')
    const dateStrings = weeks.map(toDateString)
    // Feb 1 is Sunday -> first week start is 2026-01-26
    expect(dateStrings[0]).toBe('2026-01-26')
    // All weeks are Mondays
    weeks.forEach((w) => {
      expect(w.getDay()).toBe(1)
    })
  })
})

describe('bucketByDay', () => {
  it('groups entries by date string', () => {
    const entries: TimeEntry[] = [
      { id: '1', projectId: 'p1', date: '2026-03-09', hours: 2, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '' },
      { id: '2', projectId: 'p2', date: '2026-03-09', hours: 3, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '' },
      { id: '3', projectId: 'p3', date: '2026-03-10', hours: 1, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '' },
    ]
    const bucket = bucketByDay(entries)
    expect(bucket.get('2026-03-09')).toHaveLength(2)
    expect(bucket.get('2026-03-10')).toHaveLength(1)
  })

  it('handles entries with ISO datetime strings', () => {
    const entries: TimeEntry[] = [
      { id: '1', projectId: 'p1', date: '2026-03-09T08:00:00Z', hours: 4, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '' },
    ]
    const bucket = bucketByDay(entries)
    expect(bucket.get('2026-03-09')).toHaveLength(1)
  })

  it('returns empty map for no entries', () => {
    const bucket = bucketByDay([])
    expect(bucket.size).toBe(0)
  })
})

describe('formatWeekRange', () => {
  it('returns readable week range string', () => {
    const result = formatWeekRange(new Date(2026, 2, 9)) // Mar 9 (Monday)
    // Should contain year and look like "Mar 9 - Mar 15, 2026"
    expect(result).toMatch(/2026/)
    expect(result).toMatch(/Mar/)
  })
})

describe('formatDate', () => {
  it('returns short format like Mon 3/9', () => {
    const result = formatDate(new Date(2026, 2, 9))
    // Should contain day of week abbreviation and date
    expect(result).toMatch(/Mon/)
    expect(result).toMatch(/3\/9|3-9|Mar/)
  })
})

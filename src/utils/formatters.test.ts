import { describe, it, expect } from 'vitest'
import { formatElapsed, formatHours } from './formatters'

describe('formatElapsed', () => {
  it('returns "00:00:00" for 0 seconds', () => {
    expect(formatElapsed(0)).toBe('00:00:00')
  })

  it('returns "01:01:01" for 3661 seconds', () => {
    expect(formatElapsed(3661)).toBe('01:01:01')
  })

  it('returns "23:59:59" for 86399 seconds', () => {
    expect(formatElapsed(86399)).toBe('23:59:59')
  })
})

describe('formatHours', () => {
  it('returns "1.50h" for 1.5 hours', () => {
    expect(formatHours(1.5)).toBe('1.50h')
  })

  it('returns "0.00h" for 0 hours', () => {
    expect(formatHours(0)).toBe('0.00h')
  })

  it('returns "10.12h" for 10.123 hours (truncates, not rounds)', () => {
    expect(formatHours(10.123)).toBe('10.12h')
  })
})

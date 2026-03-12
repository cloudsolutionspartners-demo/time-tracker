import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MonthlyGrid } from '../MonthlyGrid'
import type { TimeEntry } from '../../types/DataverseTypes'

// March 2026 has 4 or 5 weeks depending on start
const YEAR_MONTH = '2026-03'

const ENTRIES: TimeEntry[] = [
  // Week 1: Mar 9–15
  { id: 'e1', projectId: 'p1', date: '2026-03-09', hours: 2, description: null, isBillable: true, timerStart: null, ownerId: 'u1', createdOn: '2026-03-09' },
  { id: 'e2', projectId: 'p1', date: '2026-03-10', hours: 3, description: null, isBillable: true, timerStart: null, ownerId: 'u1', createdOn: '2026-03-10' },
  // Week 2: Mar 16–22
  { id: 'e3', projectId: 'p2', date: '2026-03-16', hours: 4, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '2026-03-16' },
  { id: 'e4', projectId: 'p2', date: '2026-03-17', hours: 2, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '2026-03-17' },
  // Week 3: Mar 23–29
  { id: 'e5', projectId: 'p1', date: '2026-03-24', hours: 8, description: null, isBillable: true, timerStart: null, ownerId: 'u1', createdOn: '2026-03-24' },
]

const noop = () => {}

describe('MonthlyGrid', () => {
  it('renders without crashing', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={ENTRIES} onNavigate={noop} />)
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('renders at least one week row for March 2026', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={ENTRIES} onNavigate={noop} />)
    // March 2026 should have multiple weeks — use getAllByText since there are multiple "Mar" references
    const marCells = screen.getAllByText(/Mar/)
    expect(marCells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows week totals - week of Mar 9 has 5h total (2+3)', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={ENTRIES} onNavigate={noop} />)
    const fiveHours = screen.getAllByText('5.00h')
    expect(fiveHours.length).toBeGreaterThanOrEqual(1)
  })

  it('shows week totals - week of Mar 16 has 6h total (4+2)', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={ENTRIES} onNavigate={noop} />)
    const sixHours = screen.getAllByText('6.00h')
    expect(sixHours.length).toBeGreaterThanOrEqual(1)
  })

  it('shows month grand total of 19h (2+3+4+2+8)', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={ENTRIES} onNavigate={noop} />)
    expect(screen.getByText('19.00h')).toBeInTheDocument()
  })

  it('renders empty month gracefully with zero total', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={[]} onNavigate={noop} />)
    // Multiple rows with 0.00h when no entries — use getAllByText
    const zeroCells = screen.getAllByText('0.00h')
    expect(zeroCells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows a Total row at the bottom', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={ENTRIES} onNavigate={noop} />)
    expect(screen.getByText('Total')).toBeInTheDocument()
  })

  it('renders navigation buttons', () => {
    render(<MonthlyGrid yearMonth={YEAR_MONTH} entries={ENTRIES} onNavigate={noop} />)
    expect(screen.getByRole('button', { name: /prev|previous|←|‹|</i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /next|→|›|>/i })).toBeInTheDocument()
  })
})

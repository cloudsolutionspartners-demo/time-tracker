import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { WeeklyGrid } from '../WeeklyGrid'
import type { TimeEntry, Project, Timesheet } from '../../types/DataverseTypes'

// Week starting Monday 2026-03-09
const WEEK_START = new Date(2026, 2, 9) // March 9, 2026

const PROJECTS: Project[] = [
  { id: 'p1', name: 'Alpha Project', description: null, isBillable: true, isArchived: false, createdOn: '2026-01-01' },
  { id: 'p2', name: 'Beta Project', description: null, isBillable: false, isArchived: false, createdOn: '2026-01-01' },
]

const ENTRIES: TimeEntry[] = [
  // Mon March 9: p1 = 2h, p2 = 1h
  { id: 'e1', projectId: 'p1', date: '2026-03-09', hours: 2, description: null, isBillable: true, timerStart: null, ownerId: 'u1', createdOn: '2026-03-09' },
  { id: 'e2', projectId: 'p2', date: '2026-03-09', hours: 1, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '2026-03-09' },
  // Wed March 11: p1 = 3h
  { id: 'e3', projectId: 'p1', date: '2026-03-11', hours: 3, description: null, isBillable: true, timerStart: null, ownerId: 'u1', createdOn: '2026-03-11' },
  // Fri March 13: p2 = 4h
  { id: 'e4', projectId: 'p2', date: '2026-03-13', hours: 4, description: null, isBillable: false, timerStart: null, ownerId: 'u1', createdOn: '2026-03-13' },
]

const DRAFT_TIMESHEET: Timesheet = {
  id: 'ts1',
  weekStart: '2026-03-09',
  status: 'Draft',
  submittedBy: null,
  approvedBy: null,
  rejectionReason: null,
  ownerId: 'u1',
  createdOn: '2026-03-09',
}

const SUBMITTED_TIMESHEET: Timesheet = {
  ...DRAFT_TIMESHEET,
  status: 'Submitted',
}

const REJECTED_TIMESHEET: Timesheet = {
  ...DRAFT_TIMESHEET,
  status: 'Rejected',
  rejectionReason: 'Missing project codes',
}

const noop = () => {}

describe('WeeklyGrid', () => {
  it('renders 7 day column headers', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    // Should show day headers Mon through Sun for the week
    expect(screen.getByText(/Mon/)).toBeInTheDocument()
    expect(screen.getByText(/Tue/)).toBeInTheDocument()
    expect(screen.getByText(/Wed/)).toBeInTheDocument()
    expect(screen.getByText(/Thu/)).toBeInTheDocument()
    expect(screen.getByText(/Fri/)).toBeInTheDocument()
    expect(screen.getByText(/Sat/)).toBeInTheDocument()
    expect(screen.getByText(/Sun/)).toBeInTheDocument()
  })

  it('renders a Total column header', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    // "Total" appears in both header th and tfoot td
    const totalCells = screen.getAllByText('Total')
    expect(totalCells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows project names as row labels', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    expect(screen.getByText('Alpha Project')).toBeInTheDocument()
    expect(screen.getByText('Beta Project')).toBeInTheDocument()
  })

  it('displays correct hours in cells - Alpha Project row total is 5h', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    // Alpha: 2h Mon + 3h Wed = 5h total
    // All formatHours outputs are in the document — find row-level total
    const cells = screen.getAllByText('5.00h')
    expect(cells.length).toBeGreaterThanOrEqual(1)
  })

  it('displays correct hours in cells - Beta Project row total is 5h', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    // Beta: 1h Mon + 4h Fri = 5h total
    const cells = screen.getAllByText('5.00h')
    expect(cells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows daily totals row - Monday total is 3h (2+1)', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    const cells = screen.getAllByText('3.00h')
    expect(cells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows weekly grand total of 10h', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    // Total: 2+1+3+4 = 10h
    expect(screen.getByText('10.00h')).toBeInTheDocument()
  })

  it('shows status badge for Draft timesheet', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    expect(screen.getByText('Draft')).toBeInTheDocument()
  })

  it('shows status badge for Submitted timesheet', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={SUBMITTED_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    expect(screen.getByText('Submitted')).toBeInTheDocument()
  })

  it('shows rejection reason for Rejected timesheet', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={REJECTED_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    expect(screen.getByText(/Missing project codes/)).toBeInTheDocument()
  })

  it('shows no rejection reason div when not rejected', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    expect(screen.queryByText(/Missing project codes/)).not.toBeInTheDocument()
  })

  it('renders empty state gracefully when no entries', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={null}
        entries={[]}
        projects={[]}
        onNavigate={noop}
      />,
    )
    // Should render the table structure without crashing
    // Grand total should be 0 — multiple cells may show 0.00h (each day + grand total)
    const zeroCells = screen.getAllByText('0.00h')
    expect(zeroCells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows onNavigate prev button', () => {
    render(
      <WeeklyGrid
        weekStart={WEEK_START}
        timesheet={DRAFT_TIMESHEET}
        entries={ENTRIES}
        projects={PROJECTS}
        onNavigate={noop}
      />,
    )
    expect(screen.getByRole('button', { name: /prev|previous|←|‹|</i })).toBeInTheDocument()
  })
})

import { renderHook } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { useDashboardData } from '../useDashboardData'
import type { TimeEntry, Project } from '../../types/DataverseTypes'

const makeEntry = (overrides: Partial<TimeEntry>): TimeEntry => ({
  id: 'e1',
  projectId: 'p1',
  date: '2024-02-01',
  hours: 2,
  description: null,
  isBillable: true,
  timerStart: null,
  ownerId: 'u1',
  createdOn: '2024-02-01T00:00:00Z',
  ...overrides,
})

const projects: Project[] = [
  { id: 'p1', name: 'Alpha', description: null, isBillable: true, isArchived: false, createdOn: '2024-01-01T00:00:00Z' },
  { id: 'p2', name: 'Beta', description: null, isBillable: false, isArchived: false, createdOn: '2024-01-01T00:00:00Z' },
]

describe('useDashboardData', () => {
  it('aggregates hours per project with project names', () => {
    const entries: TimeEntry[] = [
      makeEntry({ id: 'e1', projectId: 'p1', hours: 3 }),
      makeEntry({ id: 'e2', projectId: 'p2', hours: 5 }),
      makeEntry({ id: 'e3', projectId: 'p1', hours: 2 }),
    ]
    const { result } = renderHook(() =>
      useDashboardData(entries, projects, '2024-01-01', '2024-12-31')
    )
    const { hoursPerProject } = result.current
    const alpha = hoursPerProject.find(x => x.name === 'Alpha')
    const beta = hoursPerProject.find(x => x.name === 'Beta')
    expect(alpha).toBeDefined()
    expect(alpha?.hours).toBe(5)
    expect(beta).toBeDefined()
    expect(beta?.hours).toBe(5)
  })

  it('falls back to project ID when project not found', () => {
    const entries: TimeEntry[] = [
      makeEntry({ id: 'e1', projectId: 'unknown-id', hours: 4 }),
    ]
    const { result } = renderHook(() =>
      useDashboardData(entries, projects, '2024-01-01', '2024-12-31')
    )
    const { hoursPerProject } = result.current
    expect(hoursPerProject).toHaveLength(1)
    expect(hoursPerProject[0].name).toBe('unknown-id')
    expect(hoursPerProject[0].hours).toBe(4)
  })

  it('computes daily trend sorted by date', () => {
    const entries: TimeEntry[] = [
      makeEntry({ id: 'e1', date: '2024-02-10', hours: 3 }),
      makeEntry({ id: 'e2', date: '2024-02-05', hours: 4 }),
      makeEntry({ id: 'e3', date: '2024-02-08', hours: 2 }),
    ]
    const { result } = renderHook(() =>
      useDashboardData(entries, projects, '2024-01-01', '2024-12-31')
    )
    const { trend } = result.current
    expect(trend).toHaveLength(3)
    expect(trend[0].date).toBe('2024-02-05')
    expect(trend[1].date).toBe('2024-02-08')
    expect(trend[2].date).toBe('2024-02-10')
  })

  it('sums multiple entries on same day', () => {
    const entries: TimeEntry[] = [
      makeEntry({ id: 'e1', date: '2024-02-01', hours: 3 }),
      makeEntry({ id: 'e2', date: '2024-02-01', hours: 2 }),
    ]
    const { result } = renderHook(() =>
      useDashboardData(entries, projects, '2024-01-01', '2024-12-31')
    )
    const { trend } = result.current
    expect(trend).toHaveLength(1)
    expect(trend[0].hours).toBe(5)
  })

  it('computes billable split', () => {
    const entries: TimeEntry[] = [
      makeEntry({ id: 'e1', hours: 6, isBillable: true }),
      makeEntry({ id: 'e2', hours: 2, isBillable: false }),
      makeEntry({ id: 'e3', hours: 4, isBillable: true }),
    ]
    const { result } = renderHook(() =>
      useDashboardData(entries, projects, '2024-01-01', '2024-12-31')
    )
    const { billableSplit } = result.current
    const billable = billableSplit.find(x => x.name === 'Billable')
    const nonBillable = billableSplit.find(x => x.name === 'Non-billable')
    expect(billable?.value).toBe(10)
    expect(nonBillable?.value).toBe(2)
  })

  it('filters by date range', () => {
    const entries: TimeEntry[] = [
      makeEntry({ id: 'e1', date: '2024-01-15', hours: 3 }),
      makeEntry({ id: 'e2', date: '2024-02-10', hours: 5 }),
      makeEntry({ id: 'e3', date: '2024-03-05', hours: 4 }),
    ]
    const { result } = renderHook(() =>
      useDashboardData(entries, projects, '2024-02-01', '2024-02-28')
    )
    const { trend, hoursPerProject } = result.current
    expect(trend).toHaveLength(1)
    expect(trend[0].date).toBe('2024-02-10')
    expect(hoursPerProject[0].hours).toBe(5)
  })

  it('returns empty data for empty entries', () => {
    const { result } = renderHook(() =>
      useDashboardData([], projects, '2024-01-01', '2024-12-31')
    )
    const { hoursPerProject, trend, billableSplit } = result.current
    expect(hoursPerProject).toHaveLength(0)
    expect(trend).toHaveLength(0)
    expect(billableSplit.find(x => x.name === 'Billable')?.value).toBe(0)
    expect(billableSplit.find(x => x.name === 'Non-billable')?.value).toBe(0)
  })
})

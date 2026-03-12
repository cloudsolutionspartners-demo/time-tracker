import { useMemo } from 'react'
import type { TimeEntry, Project } from '../types/DataverseTypes'

export interface DashboardData {
  hoursPerProject: Array<{ name: string; hours: number }>
  trend: Array<{ date: string; hours: number }>
  billableSplit: Array<{ name: string; value: number }>
}

export function useDashboardData(
  entries: TimeEntry[],
  projects: Project[],
  from: string,
  to: string,
): DashboardData {
  return useMemo(() => {
    const filtered = entries.filter(e => e.date >= from && e.date <= to)
    const projectNameMap = new Map(projects.map(p => [p.id, p.name]))

    // DASH-01: hours per project
    const projectHoursMap = new Map<string, number>()
    filtered.forEach(e => {
      projectHoursMap.set(e.projectId, (projectHoursMap.get(e.projectId) ?? 0) + e.hours)
    })
    const hoursPerProject = [...projectHoursMap.entries()].map(([id, hours]) => ({
      name: projectNameMap.get(id) ?? id,
      hours,
    }))

    // DASH-02: daily trend
    const dayMap = new Map<string, number>()
    filtered.forEach(e => {
      dayMap.set(e.date, (dayMap.get(e.date) ?? 0) + e.hours)
    })
    const trend = [...dayMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, hours]) => ({ date, hours }))

    // DASH-04: billable split
    const billable = filtered.reduce((s, e) => s + (e.isBillable ? e.hours : 0), 0)
    const nonBillable = filtered.reduce((s, e) => s + (!e.isBillable ? e.hours : 0), 0)
    const billableSplit = [
      { name: 'Billable', value: billable },
      { name: 'Non-billable', value: nonBillable },
    ]

    return { hoursPerProject, trend, billableSplit }
  }, [entries, projects, from, to])
}

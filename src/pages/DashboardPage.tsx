import { useState, useEffect } from 'react'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useTimeEntries } from '../hooks/useTimeEntries'
import { useProjects } from '../hooks/useProjects'
import { useDashboardData } from '../hooks/useDashboardData'
import { DataverseService } from '../services/DataverseService'
import { HoursPerProjectChart } from '../components/charts/HoursPerProjectChart'
import { TrendChart } from '../components/charts/TrendChart'
import { BillableSplitChart } from '../components/charts/BillableSplitChart'
import { TeamOverviewChart } from '../components/charts/TeamOverviewChart'
import { toDateString } from '../utils/dateUtils'
import type { TimeEntry } from '../types/DataverseTypes'

function getMonthStart(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), 1)
  return toDateString(d)
}

export default function DashboardPage() {
  const today = new Date()
  const [from, setFrom] = useState<string>(getMonthStart(today))
  const [to, setTo] = useState<string>(toDateString(today))

  const { user, loading: userLoading } = useCurrentUser()
  const { entries, loading: entriesLoading } = useTimeEntries(user?.id ?? null)
  const { projects, loading: projectsLoading } = useProjects()

  const dashboardData = useDashboardData(entries, projects, from, to)

  // Admin: all-employees entries for team overview
  const [teamEntries, setTeamEntries] = useState<TimeEntry[]>([])

  useEffect(() => {
    if (!user || user.role !== 'admin') return

    let cancelled = false

    async function fetchAllEntries() {
      try {
        const result = await DataverseService.getTimeEntries()
        if (cancelled) return
        setTeamEntries(result.value)
      } catch {
        if (cancelled) return
        setTeamEntries([])
      }
    }

    fetchAllEntries()

    return () => {
      cancelled = true
    }
  }, [user])

  // Aggregate team entries by ownerId filtered by from/to
  const teamData = teamEntries
    .filter(e => e.date >= from && e.date <= to)
    .reduce<Map<string, number>>((acc, e) => {
      acc.set(e.ownerId, (acc.get(e.ownerId) ?? 0) + e.hours)
      return acc
    }, new Map())

  const teamChartData = [...teamData.entries()].map(([name, hours]) => ({ name, hours }))

  if (userLoading || entriesLoading || projectsLoading) {
    return <div className="page-loading">Loading dashboard...</div>
  }

  return (
    <div className="dashboard-page">
      <h1>Dashboard</h1>

      <section className="period-selector">
        <label htmlFor="from-date">From</label>
        <input
          id="from-date"
          type="date"
          value={from}
          onChange={e => setFrom(e.target.value)}
        />
        <label htmlFor="to-date">To</label>
        <input
          id="to-date"
          type="date"
          value={to}
          onChange={e => setTo(e.target.value)}
        />
      </section>

      <section className="chart-section">
        <h2>Hours per Project</h2>
        <HoursPerProjectChart data={dashboardData.hoursPerProject} />
      </section>

      <section className="chart-section">
        <h2>Daily Trend</h2>
        <TrendChart data={dashboardData.trend} />
      </section>

      <section className="chart-section">
        <h2>Billable Split</h2>
        <BillableSplitChart data={dashboardData.billableSplit} />
      </section>

      {user?.role === 'admin' && (
        <section className="chart-section">
          <h2>Team Overview</h2>
          <TeamOverviewChart data={teamChartData} />
        </section>
      )}
    </div>
  )
}

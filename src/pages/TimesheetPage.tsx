import { useState, useEffect } from 'react'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useTimesheets } from '../hooks/useTimesheets'
import { useTimeEntries } from '../hooks/useTimeEntries'
import { useProjects } from '../hooks/useProjects'
import { WeeklyGrid } from '../components/WeeklyGrid'
import { MonthlyGrid } from '../components/MonthlyGrid'
import { getWeekStart, toDateString, getWeekDays, formatWeekRange } from '../utils/dateUtils'
import { exportTimesheetPdf } from '../utils/exportPdf'

type ViewMode = 'weekly' | 'monthly'

export default function TimesheetPage() {
  const { user, loading: userLoading } = useCurrentUser()
  const { timesheets, submitTimesheet, getOrCreateDraft } = useTimesheets(user?.id ?? null)
  const { entries } = useTimeEntries(user?.id ?? null)
  const { projects, activeProjects } = useProjects()

  const [view, setView] = useState<ViewMode>('weekly')
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => getWeekStart(new Date()))
  const [currentMonth, setCurrentMonth] = useState<string>(() => {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    return `${y}-${m}`
  })

  // On weekly view mount/week change: ensure a Draft timesheet exists for this week
  useEffect(() => {
    if (!user?.id) return
    if (view !== 'weekly') return

    let cancelled = false

    async function ensureDraft() {
      try {
        await getOrCreateDraft(toDateString(currentWeekStart), user!.id)
      } catch {
        // Non-critical: timesheet may already exist or will be created later
      }
      if (cancelled) return
    }

    ensureDraft()

    return () => {
      cancelled = true
    }
  }, [user?.id, view, currentWeekStart, getOrCreateDraft])

  // Export PDF handler
  function handleExport() {
    exportTimesheetPdf({
      entries: view === 'weekly' ? weeklyEntries : monthlyEntries,
      projects,
      periodLabel: view === 'weekly' ? formatWeekRange(currentWeekStart) : currentMonth,
      employeeName: user?.fullName ?? 'Unknown',
    })
  }

  // Navigation handlers
  function handleWeeklyNavigate(direction: 'prev' | 'next') {
    setCurrentWeekStart((prev) => {
      const d = new Date(prev)
      d.setDate(d.getDate() + (direction === 'prev' ? -7 : 7))
      return d
    })
  }

  function handleMonthlyNavigate(direction: 'prev' | 'next') {
    setCurrentMonth((prev) => {
      const [year, month] = prev.split('-').map(Number)
      let newMonth = month + (direction === 'prev' ? -1 : 1)
      let newYear = year
      if (newMonth < 1) {
        newMonth = 12
        newYear -= 1
      } else if (newMonth > 12) {
        newMonth = 1
        newYear += 1
      }
      return `${newYear}-${String(newMonth).padStart(2, '0')}`
    })
  }

  // Filter entries for current view
  const weekDays = getWeekDays(currentWeekStart)
  const weekDaySet = new Set(weekDays)

  const weeklyEntries = entries.filter((e) => weekDaySet.has(e.date.split('T')[0]))
  const monthlyEntries = entries.filter((e) => e.date.split('T')[0].startsWith(currentMonth))

  // Find current timesheet for the active week
  const currentTimesheet =
    timesheets.find((ts) => ts.weekStart === toDateString(currentWeekStart)) ?? null

  const canSubmit = currentTimesheet?.status === 'Draft'

  if (userLoading) {
    return (
      <div className="timesheet-page">
        <h1>Timesheets</h1>
        <p className="loading-text">Loading...</p>
      </div>
    )
  }

  return (
    <div className="timesheet-page">
      <div className="timesheet-page-header">
        <h1>Timesheets</h1>

        {/* View toggle */}
        <div className="view-toggle">
          <button
            className={`toggle-btn${view === 'weekly' ? ' toggle-btn--active' : ''}`}
            onClick={() => setView('weekly')}
          >
            Weekly
          </button>
          <button
            className={`toggle-btn${view === 'monthly' ? ' toggle-btn--active' : ''}`}
            onClick={() => setView('monthly')}
          >
            Monthly
          </button>
        </div>

        {/* Submit button: only for Draft timesheets in weekly view */}
        {view === 'weekly' && canSubmit && currentTimesheet && (
          <button
            className="btn-primary submit-btn"
            onClick={() => submitTimesheet(currentTimesheet.id)}
          >
            Submit for Approval
          </button>
        )}

        <button className="btn-secondary" onClick={handleExport}>
          Export PDF
        </button>
      </div>

      {/* Navigation label */}
      {view === 'weekly' && (
        <div className="nav-label">{formatWeekRange(currentWeekStart)}</div>
      )}
      {view === 'monthly' && (
        <div className="nav-label">{currentMonth}</div>
      )}

      {/* Grid views */}
      {view === 'weekly' && (
        <WeeklyGrid
          weekStart={currentWeekStart}
          timesheet={currentTimesheet}
          entries={weeklyEntries}
          projects={projects.length > 0 ? projects : activeProjects}
          onNavigate={handleWeeklyNavigate}
        />
      )}

      {view === 'monthly' && (
        <MonthlyGrid
          yearMonth={currentMonth}
          entries={monthlyEntries}
          onNavigate={handleMonthlyNavigate}
        />
      )}
    </div>
  )
}

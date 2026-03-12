import type { TimeEntry, Project, Timesheet } from '../types/DataverseTypes'
import { getWeekDays, bucketByDay, formatDate } from '../utils/dateUtils'
import { formatHours } from '../utils/formatters'

interface WeeklyGridProps {
  weekStart: Date
  timesheet: Timesheet | null
  entries: TimeEntry[]
  projects: Project[]
  onSubmit?: () => void
  onNavigate: (direction: 'prev' | 'next') => void
}

const STATUS_CLASSES: Record<string, string> = {
  Draft: 'status-draft',
  Submitted: 'status-submitted',
  Approved: 'status-approved',
  Rejected: 'status-rejected',
}

export function WeeklyGrid({
  weekStart,
  timesheet,
  entries,
  projects,
  onSubmit,
  onNavigate,
}: WeeklyGridProps) {
  const weekDays = getWeekDays(weekStart)
  const dayBucket = bucketByDay(entries)

  // Gather unique project IDs from entries and build lookup map
  const projectIdSet = new Set<string>(entries.map((e) => e.projectId))
  const projectIds = Array.from(projectIdSet)
  const projectMap = new Map(projects.map((p) => [p.id, p.name]))

  // Compute hours for a specific project on a specific day
  function hoursForProjectDay(projectId: string, day: string): number {
    const dayEntries = dayBucket.get(day) ?? []
    return dayEntries
      .filter((e) => e.projectId === projectId)
      .reduce((sum, e) => sum + e.hours, 0)
  }

  // Daily totals: sum of all entries per day
  const dailyTotals = weekDays.map((day) => {
    const dayEntries = dayBucket.get(day) ?? []
    return dayEntries.reduce((sum, e) => sum + e.hours, 0)
  })

  const weeklyGrandTotal = dailyTotals.reduce((sum, h) => sum + h, 0)

  const canEdit = timesheet?.status === 'Draft' || timesheet === null
  const status = timesheet?.status ?? null

  return (
    <div className="weekly-grid-wrapper">
      {/* Navigation and status header */}
      <div className="grid-header">
        <button
          aria-label="prev"
          onClick={() => onNavigate('prev')}
          className="nav-btn"
        >
          &lsaquo;
        </button>
        <div className="grid-header-info">
          {status && (
            <span className={`status-badge ${STATUS_CLASSES[status] ?? ''}`}>{status}</span>
          )}
        </div>
        <button
          aria-label="next"
          onClick={() => onNavigate('next')}
          className="nav-btn"
        >
          &rsaquo;
        </button>
      </div>

      {/* Rejection reason */}
      {timesheet?.status === 'Rejected' && timesheet.rejectionReason && (
        <div className="rejection-reason">
          Rejected: {timesheet.rejectionReason}
        </div>
      )}

      {/* Submit button */}
      {canEdit && onSubmit && (
        <button className="submit-btn" onClick={onSubmit}>
          Submit for Approval
        </button>
      )}

      <table className="timesheet-grid">
        <thead>
          <tr>
            <th>Project</th>
            {weekDays.map((day) => {
              const d = new Date(day + 'T00:00:00')
              return <th key={day}>{formatDate(d)}</th>
            })}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {projectIds.map((projectId) => {
            const projectName = projectMap.get(projectId) ?? projectId
            const rowHours = weekDays.map((day) => hoursForProjectDay(projectId, day))
            const rowTotal = rowHours.reduce((sum, h) => sum + h, 0)
            return (
              <tr key={projectId}>
                <td>{projectName}</td>
                {rowHours.map((hours, i) => (
                  <td key={weekDays[i]}>
                    {hours > 0 ? formatHours(hours) : '—'}
                  </td>
                ))}
                <td className="grid-total">{formatHours(rowTotal)}</td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            {dailyTotals.map((total, i) => (
              <td key={weekDays[i]} className="grid-total">
                {formatHours(total)}
              </td>
            ))}
            <td className="grid-total">{formatHours(weeklyGrandTotal)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

import type { TimeEntry } from '../types/DataverseTypes'
import { getMonthWeeks, toDateString, formatWeekRange } from '../utils/dateUtils'
import { formatHours } from '../utils/formatters'

interface MonthlyGridProps {
  yearMonth: string
  entries: TimeEntry[]
  onNavigate: (direction: 'prev' | 'next') => void
}

export function MonthlyGrid({ yearMonth, entries, onNavigate }: MonthlyGridProps) {
  const weeks = getMonthWeeks(yearMonth)

  // For a given week (weekStart), get entries within that 7-day window
  function entriesForWeek(weekStart: Date): TimeEntry[] {
    const days = new Set<string>()
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart)
      d.setDate(d.getDate() + i)
      days.add(toDateString(d))
    }
    return entries.filter((e) => days.has(e.date.split('T')[0]))
  }

  const weekRows = weeks.map((weekStart) => {
    const weekEntries = entriesForWeek(weekStart)
    const weekTotal = weekEntries.reduce((sum, e) => sum + e.hours, 0)
    return { weekStart, weekTotal }
  })

  const monthTotal = weekRows.reduce((sum, row) => sum + row.weekTotal, 0)

  return (
    <div className="monthly-grid-wrapper">
      <div className="grid-header">
        <button
          aria-label="prev"
          onClick={() => onNavigate('prev')}
          className="nav-btn"
        >
          &lsaquo;
        </button>
        <span className="month-label">{yearMonth}</span>
        <button
          aria-label="next"
          onClick={() => onNavigate('next')}
          className="nav-btn"
        >
          &rsaquo;
        </button>
      </div>

      <table className="timesheet-grid monthly-grid">
        <thead>
          <tr>
            <th>Week Of</th>
            <th>Total Hours</th>
          </tr>
        </thead>
        <tbody>
          {weekRows.map(({ weekStart, weekTotal }) => (
            <tr key={toDateString(weekStart)}>
              <td>{formatWeekRange(weekStart)}</td>
              <td className="grid-total">{formatHours(weekTotal)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            <td className="grid-total">{formatHours(monthTotal)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

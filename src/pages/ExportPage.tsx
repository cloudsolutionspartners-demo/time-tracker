import { useState, useEffect } from 'react'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useProjects } from '../hooks/useProjects'
import { DataverseService } from '../services/DataverseService'
import { exportTimesheetPdf } from '../utils/exportPdf'
import { toDateString } from '../utils/dateUtils'
import type { TimeEntry } from '../types/DataverseTypes'

function getMonthStart(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), 1)
  return toDateString(d)
}

export default function ExportPage() {
  const today = new Date()
  const { user } = useCurrentUser()
  const { projects } = useProjects()

  const [allEntries, setAllEntries] = useState<TimeEntry[]>([])
  const [selectedOwner, setSelectedOwner] = useState<string>('')
  const [from, setFrom] = useState<string>(getMonthStart(today))
  const [to, setTo] = useState<string>(toDateString(today))

  useEffect(() => {
    if (!user || user.role !== 'admin') return

    let cancelled = false

    async function fetchAllEntries() {
      try {
        const result = await DataverseService.getTimeEntries()
        if (cancelled) return
        setAllEntries(result.value)
      } catch {
        if (cancelled) return
        setAllEntries([])
      }
    }

    fetchAllEntries()

    return () => {
      cancelled = true
    }
  }, [user])

  const ownerIds = [...new Set(allEntries.map((e) => e.ownerId))]

  function handleExport() {
    const filtered = allEntries.filter(
      (e) =>
        e.ownerId === selectedOwner &&
        e.date.split('T')[0] >= from &&
        e.date.split('T')[0] <= to,
    )
    exportTimesheetPdf({
      entries: filtered,
      projects,
      periodLabel: `${from} to ${to}`,
      employeeName: selectedOwner,
    })
  }

  if (user && user.role !== 'admin') {
    return (
      <div className="export-page">
        <h1>Export Timesheets</h1>
        <p>Access denied. Admin role required.</p>
      </div>
    )
  }

  return (
    <div className="export-page">
      <h1>Export Timesheets</h1>

      <section className="export-form">
        <div className="form-group">
          <label htmlFor="employee-select">Employee</label>
          <select
            id="employee-select"
            value={selectedOwner}
            onChange={(e) => setSelectedOwner(e.target.value)}
          >
            <option value="">Select employee...</option>
            {ownerIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="from-date">From</label>
          <input
            id="from-date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="to-date">To</label>
          <input
            id="to-date"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>

        <button
          className="btn-primary"
          disabled={!selectedOwner}
          onClick={handleExport}
        >
          Export PDF
        </button>
      </section>
    </div>
  )
}

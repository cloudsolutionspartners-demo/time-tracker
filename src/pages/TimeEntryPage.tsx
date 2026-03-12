import { useState } from 'react'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useProjects } from '../hooks/useProjects'
import { useTimer } from '../hooks/useTimer'
import { useTimeEntries } from '../hooks/useTimeEntries'
import { TimerWidget } from '../components/TimerWidget'
import { TimeEntryForm } from '../components/TimeEntryForm'
import { formatHours } from '../utils/formatters'
import type { TimeEntry } from '../types/DataverseTypes'

export default function TimeEntryPage() {
  const { user } = useCurrentUser()
  const { activeProjects, loading: projectsLoading } = useProjects()
  const timer = useTimer(user)
  const entries = useTimeEntries(user?.id ?? null)

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null)

  function handleTimerStop() {
    entries.refresh()
  }

  async function handleCreateSubmit(data: Omit<TimeEntry, 'id' | 'createdOn'>) {
    await entries.createEntry(data)
    setShowCreateForm(false)
  }

  async function handleEditSubmit(data: Omit<TimeEntry, 'id' | 'createdOn'>) {
    if (!editingEntry) return
    await entries.updateEntry(editingEntry.id, data)
    setEditingEntry(null)
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this time entry?')) return
    await entries.deleteEntry(id)
  }

  function getProjectName(projectId: string): string {
    return activeProjects.find((p) => p.id === projectId)?.name ?? 'Unknown Project'
  }

  return (
    <div className="time-entry-page">
      <div className="time-entry-header">
        <h1>Time</h1>
      </div>

      <div className="timer-widget-container">
        <TimerWidget
          timer={timer}
          activeProjects={activeProjects}
          onTimerStop={handleTimerStop}
        />
      </div>

      <div className="entry-list-section">
        <div className="entry-list-header">
          <h2>Time Entries</h2>
          {!showCreateForm && !editingEntry && (
            <button
              className="btn-primary"
              onClick={() => setShowCreateForm(true)}
            >
              Add Time Entry
            </button>
          )}
        </div>

        {showCreateForm && user && (
          <div className="entry-form-container">
            <h3>New Time Entry</h3>
            <TimeEntryForm
              activeProjects={activeProjects}
              onSubmit={handleCreateSubmit}
              onCancel={() => setShowCreateForm(false)}
              currentUserId={user.id}
            />
          </div>
        )}

        {editingEntry && user && (
          <div className="entry-form-container">
            <h3>Edit Time Entry</h3>
            <TimeEntryForm
              activeProjects={activeProjects}
              initialValues={editingEntry}
              onSubmit={handleEditSubmit}
              onCancel={() => setEditingEntry(null)}
              currentUserId={user.id}
            />
          </div>
        )}

        {projectsLoading && <p className="loading-text">Loading projects...</p>}
        {entries.loading && <p className="loading-text">Loading entries...</p>}
        {entries.error && <p className="error-text">{entries.error}</p>}

        {!entries.loading && entries.entries.length === 0 && (
          <p className="placeholder-text">No time entries yet.</p>
        )}

        {entries.entries.length > 0 && (
          <table className="entries-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Project</th>
                <th>Hours</th>
                <th>Description</th>
                <th>Billable</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.date.split('T')[0]}</td>
                  <td>{getProjectName(entry.projectId)}</td>
                  <td>{formatHours(entry.hours)}</td>
                  <td>{entry.description ?? '—'}</td>
                  <td>
                    <span className={`badge-billable ${entry.isBillable ? 'badge-billable--yes' : 'badge-billable--no'}`}>
                      {entry.isBillable ? 'Billable' : 'Non-billable'}
                    </span>
                  </td>
                  <td>
                    <div className="entry-actions">
                      <button
                        className="btn-secondary"
                        onClick={() => {
                          setShowCreateForm(false)
                          setEditingEntry(entry)
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-danger"
                        onClick={() => handleDelete(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

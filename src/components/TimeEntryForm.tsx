import { useState } from 'react'
import type { Project, TimeEntry } from '../types/DataverseTypes'

interface TimeEntryFormProps {
  activeProjects: Project[]
  initialValues?: Partial<TimeEntry>
  onSubmit: (data: Omit<TimeEntry, 'id' | 'createdOn'>) => Promise<void>
  onCancel: () => void
  currentUserId: string
}

export function TimeEntryForm({
  activeProjects,
  initialValues,
  onSubmit,
  onCancel,
  currentUserId,
}: TimeEntryFormProps) {
  const today = new Date().toISOString().split('T')[0]

  const [projectId, setProjectId] = useState(initialValues?.projectId ?? '')
  const [date, setDate] = useState(
    initialValues?.date ? initialValues.date.split('T')[0] : today,
  )
  const [hours, setHours] = useState(
    initialValues?.hours !== undefined ? String(initialValues.hours) : '',
  )
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [isBillable, setIsBillable] = useState(initialValues?.isBillable ?? true)

  const [projectError, setProjectError] = useState<string | null>(null)
  const [dateError, setDateError] = useState<string | null>(null)
  const [hoursError, setHoursError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const isEditMode = !!initialValues

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    let valid = true

    if (!projectId) {
      setProjectError('Project is required')
      valid = false
    } else {
      setProjectError(null)
    }

    if (!date) {
      setDateError('Date is required')
      valid = false
    } else {
      setDateError(null)
    }

    const hoursNum = parseFloat(hours)
    if (isNaN(hoursNum) || hoursNum <= 0 || hoursNum > 24) {
      setHoursError('Hours must be between 0.25 and 24')
      valid = false
    } else {
      setHoursError(null)
    }

    if (!valid) return

    setSubmitError(null)
    setSubmitting(true)

    try {
      await onSubmit({
        projectId,
        date,
        hours: hoursNum,
        description: description.trim() || null,
        isBillable,
        timerStart: null,
        ownerId: currentUserId,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save time entry'
      setSubmitError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="project-form">
      <div className="form-field">
        <label htmlFor="entry-project">Project</label>
        <select
          id="entry-project"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          disabled={submitting}
          className="form-select"
        >
          <option value="">Select a project...</option>
          {activeProjects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {projectError && <span className="field-error">{projectError}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="entry-date">Date</label>
        <input
          id="entry-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          disabled={submitting}
        />
        {dateError && <span className="field-error">{dateError}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="entry-hours">Hours</label>
        <input
          id="entry-hours"
          type="number"
          step="0.25"
          min="0.25"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          disabled={submitting}
          placeholder="e.g. 1.5"
        />
        {hoursError && <span className="field-error">{hoursError}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="entry-description">Description</label>
        <textarea
          id="entry-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={submitting}
          placeholder="What did you work on?"
          rows={3}
        />
      </div>

      <div className="form-field form-field--checkbox">
        <label>
          <input
            type="checkbox"
            checked={isBillable}
            onChange={(e) => setIsBillable(e.target.checked)}
            disabled={submitting}
          />
          Billable
        </label>
      </div>

      {submitError && <div className="submit-error">{submitError}</div>}

      <div className="form-actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : isEditMode ? 'Save Changes' : 'Add Entry'}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
      </div>
    </form>
  )
}

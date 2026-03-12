import { useState } from 'react'
import type { Project } from '../types/DataverseTypes'

interface ProjectFormProps {
  initialValues?: Pick<Project, 'name' | 'description' | 'isBillable'>
  onSubmit: (data: Pick<Project, 'name' | 'description' | 'isBillable'>) => Promise<void>
  onCancel: () => void
}

export function ProjectForm({ initialValues, onSubmit, onCancel }: ProjectFormProps) {
  const [name, setName] = useState(initialValues?.name ?? '')
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [isBillable, setIsBillable] = useState(initialValues?.isBillable ?? true)
  const [nameError, setNameError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!name.trim()) {
      setNameError('Project name is required')
      return
    }

    setNameError(null)
    setSubmitError(null)
    setSubmitting(true)

    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
        isBillable,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save project'
      setSubmitError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="project-form">
      <div className="form-field">
        <label htmlFor="project-name">Project Name</label>
        <input
          id="project-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={submitting}
          placeholder="Enter project name"
        />
        {nameError && <span className="field-error">{nameError}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="project-description">Description</label>
        <textarea
          id="project-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={submitting}
          placeholder="Optional description"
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
          {submitting ? 'Saving...' : initialValues ? 'Save Changes' : 'Create Project'}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
      </div>
    </form>
  )
}

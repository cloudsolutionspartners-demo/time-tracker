import { useState } from 'react'
import type { Project } from '../types/DataverseTypes'
import { useProjects } from '../hooks/useProjects'
import { ProjectForm } from '../components/ProjectForm'

type FormMode =
  | { type: 'hidden' }
  | { type: 'create' }
  | { type: 'edit'; project: Project }

export default function ProjectsPage() {
  const { activeProjects, loading, error, createProject, updateProject, archiveProject } =
    useProjects()

  const [formMode, setFormMode] = useState<FormMode>({ type: 'hidden' })

  function openCreate() {
    setFormMode({ type: 'create' })
  }

  function openEdit(project: Project) {
    setFormMode({ type: 'edit', project })
  }

  function closeForm() {
    setFormMode({ type: 'hidden' })
  }

  async function handleCreate(data: Pick<Project, 'name' | 'description' | 'isBillable'>) {
    await createProject({ ...data, isArchived: false })
    closeForm()
  }

  async function handleEdit(
    id: string,
    data: Pick<Project, 'name' | 'description' | 'isBillable'>,
  ) {
    await updateProject(id, data)
    closeForm()
  }

  async function handleArchive(id: string, name: string) {
    if (!window.confirm(`Archive project "${name}"? It will no longer appear in the active list.`)) {
      return
    }
    await archiveProject(id)
  }

  return (
    <div className="projects-page">
      <div className="projects-header">
        <h1>Projects</h1>
        {formMode.type === 'hidden' && (
          <button className="btn-primary" onClick={openCreate}>
            New Project
          </button>
        )}
      </div>

      {formMode.type !== 'hidden' && (
        <div className="project-form-container">
          <h2>{formMode.type === 'create' ? 'New Project' : 'Edit Project'}</h2>
          <ProjectForm
            initialValues={
              formMode.type === 'edit'
                ? {
                    name: formMode.project.name,
                    description: formMode.project.description,
                    isBillable: formMode.project.isBillable,
                  }
                : undefined
            }
            onSubmit={
              formMode.type === 'create'
                ? handleCreate
                : (data) => handleEdit(formMode.project.id, data)
            }
            onCancel={closeForm}
          />
        </div>
      )}

      {loading && <p className="loading-text">Loading projects...</p>}

      {error && <p className="error-text">Error: {error}</p>}

      {!loading && !error && activeProjects.length === 0 && (
        <p className="placeholder-text">No active projects. Create one to get started.</p>
      )}

      {!loading && activeProjects.length > 0 && (
        <table className="projects-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>Billable</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {activeProjects.map((project) => (
              <tr key={project.id}>
                <td>{project.name}</td>
                <td>{project.description ?? '—'}</td>
                <td>
                  <span className={`badge-billable ${project.isBillable ? 'badge-billable--yes' : 'badge-billable--no'}`}>
                    {project.isBillable ? 'Billable' : 'Non-billable'}
                  </span>
                </td>
                <td className="project-actions">
                  <button className="btn-secondary" onClick={() => openEdit(project)}>
                    Edit
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => handleArchive(project.id, project.name)}
                  >
                    Archive
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

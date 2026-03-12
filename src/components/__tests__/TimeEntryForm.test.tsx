import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { TimeEntryForm } from '../TimeEntryForm'
import type { Project } from '../../types/DataverseTypes'

const mockProjects: Project[] = [
  {
    id: 'proj-1',
    name: 'Alpha Project',
    description: null,
    isBillable: true,
    isArchived: false,
    createdOn: '2026-01-01T00:00:00Z',
  },
  {
    id: 'proj-2',
    name: 'Beta Project',
    description: 'Beta',
    isBillable: false,
    isArchived: false,
    createdOn: '2026-01-02T00:00:00Z',
  },
]

const CURRENT_USER_ID = 'user-abc'

describe('TimeEntryForm', () => {
  it('renders project dropdown populated from activeProjects', () => {
    render(
      <TimeEntryForm
        activeProjects={mockProjects}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        currentUserId={CURRENT_USER_ID}
      />,
    )

    expect(screen.getByRole('option', { name: /alpha project/i })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /beta project/i })).toBeInTheDocument()
  })

  it('renders isBillable checkbox checked by default (TIME-06)', () => {
    render(
      <TimeEntryForm
        activeProjects={mockProjects}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        currentUserId={CURRENT_USER_ID}
      />,
    )

    const billableCheckbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(billableCheckbox).toBeInTheDocument()
    expect(billableCheckbox.checked).toBe(true)
  })

  it('calls onSubmit with isBillable value from checkbox', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <TimeEntryForm
        activeProjects={mockProjects}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        currentUserId={CURRENT_USER_ID}
      />,
    )

    // Select project
    fireEvent.change(screen.getByLabelText(/project/i), {
      target: { value: 'proj-1' },
    })

    // Set date
    fireEvent.change(screen.getByLabelText(/date/i), {
      target: { value: '2026-03-10' },
    })

    // Set hours
    fireEvent.change(screen.getByLabelText(/hours/i), {
      target: { value: '2' },
    })

    // Uncheck billable
    const billableCheckbox = screen.getByRole('checkbox') as HTMLInputElement
    fireEvent.click(billableCheckbox)
    expect(billableCheckbox.checked).toBe(false)

    // Submit
    fireEvent.click(screen.getByRole('button', { name: /add entry/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 'proj-1',
          date: '2026-03-10',
          hours: 2,
          isBillable: false,
          ownerId: CURRENT_USER_ID,
          timerStart: null,
        }),
      )
    })
  })

  it('pre-fills fields in edit mode from initialValues', () => {
    const initialValues = {
      projectId: 'proj-2',
      date: '2026-03-05T00:00:00Z',
      hours: 3.5,
      description: 'Existing work',
      isBillable: false,
      timerStart: null as string | null,
      ownerId: CURRENT_USER_ID,
    }

    render(
      <TimeEntryForm
        activeProjects={mockProjects}
        initialValues={initialValues}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        currentUserId={CURRENT_USER_ID}
      />,
    )

    const projectSelect = screen.getByLabelText(/project/i) as HTMLSelectElement
    expect(projectSelect.value).toBe('proj-2')

    const dateInput = screen.getByLabelText(/date/i) as HTMLInputElement
    expect(dateInput.value).toBe('2026-03-05')

    const hoursInput = screen.getByLabelText(/hours/i) as HTMLInputElement
    expect(hoursInput.value).toBe('3.5')

    const descTextarea = screen.getByLabelText(/description/i) as HTMLTextAreaElement
    expect(descTextarea.value).toBe('Existing work')

    const billableCheckbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(billableCheckbox.checked).toBe(false)

    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
  })

  it('shows validation errors when required fields are missing', async () => {
    const onSubmit = vi.fn()

    render(
      <TimeEntryForm
        activeProjects={mockProjects}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        currentUserId={CURRENT_USER_ID}
      />,
    )

    // Submit without filling any fields
    fireEvent.click(screen.getByRole('button', { name: /add entry/i }))

    await waitFor(() => {
      expect(screen.getByText(/project is required/i)).toBeInTheDocument()
    })

    expect(onSubmit).not.toHaveBeenCalled()
  })
})

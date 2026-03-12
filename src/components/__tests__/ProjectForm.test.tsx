import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ProjectForm } from '../ProjectForm'

describe('ProjectForm', () => {
  it('renders empty form in create mode (no initialValues)', () => {
    render(<ProjectForm onSubmit={vi.fn()} onCancel={vi.fn()} />)

    const nameInput = screen.getByLabelText(/project name/i) as HTMLInputElement
    const descInput = screen.getByLabelText(/description/i) as HTMLTextAreaElement
    const billableCheckbox = screen.getByRole('checkbox') as HTMLInputElement

    expect(nameInput.value).toBe('')
    expect(descInput.value).toBe('')
    // isBillable defaults to true in create mode
    expect(billableCheckbox.checked).toBe(true)
    expect(screen.getByRole('button', { name: /create project/i })).toBeInTheDocument()
  })

  it('renders pre-filled form in edit mode (with initialValues)', () => {
    const initialValues = {
      name: 'Existing Project',
      description: 'Some description',
      isBillable: false,
    }

    render(<ProjectForm initialValues={initialValues} onSubmit={vi.fn()} onCancel={vi.fn()} />)

    const nameInput = screen.getByLabelText(/project name/i) as HTMLInputElement
    const descInput = screen.getByLabelText(/description/i) as HTMLTextAreaElement
    const billableCheckbox = screen.getByRole('checkbox') as HTMLInputElement

    expect(nameInput.value).toBe('Existing Project')
    expect(descInput.value).toBe('Some description')
    expect(billableCheckbox.checked).toBe(false)
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
  })

  it('calls onSubmit with form data on submit', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(<ProjectForm onSubmit={onSubmit} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: 'My Project' },
    })
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'A description' },
    })

    fireEvent.click(screen.getByRole('button', { name: /create project/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'My Project',
        description: 'A description',
        isBillable: true,
      })
    })
  })

  it('shows error when name is empty and does not call onSubmit', async () => {
    const onSubmit = vi.fn()

    render(<ProjectForm onSubmit={onSubmit} onCancel={vi.fn()} />)

    // Submit with empty name
    fireEvent.click(screen.getByRole('button', { name: /create project/i }))

    await waitFor(() => {
      expect(screen.getByText(/project name is required/i)).toBeInTheDocument()
    })

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('disables submit button while submitting', async () => {
    // onSubmit that never resolves to keep submitting state
    const onSubmit = vi.fn().mockImplementation(() => new Promise(() => {}))

    render(<ProjectForm onSubmit={onSubmit} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: 'Test Project' },
    })

    fireEvent.click(screen.getByRole('button', { name: /create project/i }))

    await waitFor(() => {
      const submitButton = screen.getByRole('button', { name: /saving/i })
      expect(submitButton).toBeDisabled()
    })
  })
})

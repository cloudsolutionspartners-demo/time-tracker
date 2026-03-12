import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ExportPage from '../ExportPage'

// Mock hooks and services
vi.mock('../../hooks/useCurrentUser', () => ({
  useCurrentUser: vi.fn(),
}))

vi.mock('../../hooks/useProjects', () => ({
  useProjects: vi.fn(),
}))

vi.mock('../../services/DataverseService', () => ({
  DataverseService: {
    getTimeEntries: vi.fn(),
  },
}))

vi.mock('../../utils/exportPdf', () => ({
  exportTimesheetPdf: vi.fn(),
}))

import { useCurrentUser } from '../../hooks/useCurrentUser'
import { useProjects } from '../../hooks/useProjects'
import { DataverseService } from '../../services/DataverseService'
import { exportTimesheetPdf } from '../../utils/exportPdf'
import type { CurrentUser, TimeEntry, Project } from '../../types/DataverseTypes'

const MOCK_ADMIN: CurrentUser = {
  id: 'admin-1',
  fullName: 'Admin User',
  email: 'admin@example.com',
  role: 'admin',
}

const MOCK_EMPLOYEE: CurrentUser = {
  id: 'user-1',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  role: 'employee',
}

const MOCK_ENTRIES: TimeEntry[] = [
  {
    id: 'e1',
    projectId: 'p1',
    date: '2026-03-01',
    hours: 4,
    description: 'Task A',
    isBillable: true,
    timerStart: null,
    ownerId: 'owner-1',
    createdOn: '2026-03-01',
  },
  {
    id: 'e2',
    projectId: 'p1',
    date: '2026-03-05',
    hours: 6,
    description: 'Task B',
    isBillable: false,
    timerStart: null,
    ownerId: 'owner-2',
    createdOn: '2026-03-05',
  },
]

const MOCK_PROJECTS: Project[] = [
  {
    id: 'p1',
    name: 'Test Project',
    description: null,
    isBillable: true,
    isArchived: false,
    createdOn: '2026-01-01',
  },
]

function setupAdminMocks() {
  vi.mocked(useCurrentUser).mockReturnValue({
    user: MOCK_ADMIN,
    loading: false,
    error: null,
  })

  vi.mocked(useProjects).mockReturnValue({
    projects: MOCK_PROJECTS,
    activeProjects: MOCK_PROJECTS,
    loading: false,
    error: null,
    createProject: vi.fn(),
    updateProject: vi.fn(),
    archiveProject: vi.fn(),
    refresh: vi.fn(),
  })

  vi.mocked(DataverseService.getTimeEntries as ReturnType<typeof vi.fn>).mockResolvedValue({
    value: MOCK_ENTRIES,
  })
}

function setupEmployeeMocks() {
  vi.mocked(useCurrentUser).mockReturnValue({
    user: MOCK_EMPLOYEE,
    loading: false,
    error: null,
  })

  vi.mocked(useProjects).mockReturnValue({
    projects: MOCK_PROJECTS,
    activeProjects: MOCK_PROJECTS,
    loading: false,
    error: null,
    createProject: vi.fn(),
    updateProject: vi.fn(),
    archiveProject: vi.fn(),
    refresh: vi.fn(),
  })

  vi.mocked(DataverseService.getTimeEntries as ReturnType<typeof vi.fn>).mockResolvedValue({
    value: [],
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ExportPage', () => {
  it('renders heading "Export Timesheets", employee selector, date inputs, and Export PDF button for admin', async () => {
    setupAdminMocks()
    render(<ExportPage />)

    expect(screen.getByText('Export Timesheets')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByRole('combobox')).toBeInTheDocument()
    })

    const dateInputs = screen.getAllByDisplayValue(/\d{4}-\d{2}-\d{2}/)
    expect(dateInputs.length).toBeGreaterThanOrEqual(2)

    expect(screen.getByRole('button', { name: /export pdf/i })).toBeInTheDocument()
  })

  it('shows access denied message for non-admin users', () => {
    setupEmployeeMocks()
    render(<ExportPage />)

    expect(screen.getByText('Export Timesheets')).toBeInTheDocument()
    expect(screen.getByText(/access denied/i)).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('populates employee dropdown with unique ownerIds from fetched entries', async () => {
    setupAdminMocks()
    render(<ExportPage />)

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'owner-1' })).toBeInTheDocument()
    })
    expect(screen.getByRole('option', { name: 'owner-2' })).toBeInTheDocument()
  })

  it('calls exportTimesheetPdf with entries filtered to selected employee and date range', async () => {
    setupAdminMocks()
    render(<ExportPage />)

    // Wait for dropdown to be populated
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'owner-1' })).toBeInTheDocument()
    })

    // Select an employee
    const select = screen.getByRole('combobox')
    await userEvent.selectOptions(select, 'owner-1')

    // Click Export PDF
    const exportBtn = screen.getByRole('button', { name: /export pdf/i })
    await userEvent.click(exportBtn)

    expect(exportTimesheetPdf).toHaveBeenCalledOnce()
    const call = vi.mocked(exportTimesheetPdf).mock.calls[0][0]
    expect(call.entries).toHaveLength(1)
    expect(call.entries[0].ownerId).toBe('owner-1')
    expect(call.employeeName).toBe('owner-1')
  })

  it('Export PDF button is disabled when no employee is selected', async () => {
    setupAdminMocks()
    render(<ExportPage />)

    await waitFor(() => {
      expect(screen.getByRole('combobox')).toBeInTheDocument()
    })

    const exportBtn = screen.getByRole('button', { name: /export pdf/i })
    expect(exportBtn).toBeDisabled()
  })
})

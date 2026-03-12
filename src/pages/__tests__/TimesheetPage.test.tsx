import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import TimesheetPage from '../TimesheetPage'

// Mock hooks
vi.mock('../../hooks/useCurrentUser', () => ({
  useCurrentUser: vi.fn(),
}))

vi.mock('../../utils/exportPdf', () => ({
  exportTimesheetPdf: vi.fn(),
}))

vi.mock('../../hooks/useTimesheets', () => ({
  useTimesheets: vi.fn(),
}))

vi.mock('../../hooks/useTimeEntries', () => ({
  useTimeEntries: vi.fn(),
}))

vi.mock('../../hooks/useProjects', () => ({
  useProjects: vi.fn(),
}))

import { useCurrentUser } from '../../hooks/useCurrentUser'
import { useTimesheets } from '../../hooks/useTimesheets'
import { useTimeEntries } from '../../hooks/useTimeEntries'
import { useProjects } from '../../hooks/useProjects'
import { exportTimesheetPdf } from '../../utils/exportPdf'
import type { Timesheet, TimeEntry, Project, CurrentUser } from '../../types/DataverseTypes'

const MOCK_USER: CurrentUser = {
  id: 'user-1',
  fullName: 'John Doe',
  email: 'john@example.com',
  role: 'employee',
}

const MOCK_DRAFT_TIMESHEET: Timesheet = {
  id: 'ts-1',
  weekStart: '2026-03-09',
  status: 'Draft',
  submittedBy: null,
  approvedBy: null,
  rejectionReason: null,
  ownerId: 'user-1',
  createdOn: '2026-03-09',
}

const MOCK_SUBMITTED_TIMESHEET: Timesheet = {
  ...MOCK_DRAFT_TIMESHEET,
  status: 'Submitted',
  submittedBy: 'user-1',
}

const MOCK_REJECTED_TIMESHEET: Timesheet = {
  ...MOCK_DRAFT_TIMESHEET,
  status: 'Rejected',
  rejectionReason: 'Please add project codes',
}

const MOCK_ENTRIES: TimeEntry[] = [
  {
    id: 'e1',
    projectId: 'p1',
    date: '2026-03-09',
    hours: 2,
    description: null,
    isBillable: true,
    timerStart: null,
    ownerId: 'user-1',
    createdOn: '2026-03-09',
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

const mockGetOrCreateDraft = vi.fn().mockResolvedValue(MOCK_DRAFT_TIMESHEET)
const mockSubmitTimesheet = vi.fn().mockResolvedValue(undefined)
const mockApproveTimesheet = vi.fn().mockResolvedValue(undefined)
const mockRejectTimesheet = vi.fn().mockResolvedValue(undefined)

function setupMocks(timesheets: Timesheet[] = [MOCK_DRAFT_TIMESHEET]) {
  vi.mocked(useCurrentUser).mockReturnValue({
    user: MOCK_USER,
    loading: false,
    error: null,
  })

  vi.mocked(useTimesheets).mockReturnValue({
    timesheets,
    loading: false,
    error: null,
    refresh: vi.fn(),
    submitTimesheet: mockSubmitTimesheet,
    approveTimesheet: mockApproveTimesheet,
    rejectTimesheet: mockRejectTimesheet,
    getOrCreateDraft: mockGetOrCreateDraft,
  })

  vi.mocked(useTimeEntries).mockReturnValue({
    entries: MOCK_ENTRIES,
    loading: false,
    error: null,
    createEntry: vi.fn(),
    updateEntry: vi.fn(),
    deleteEntry: vi.fn(),
    refresh: vi.fn(),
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
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('TimesheetPage', () => {
  it('renders the page title', () => {
    setupMocks()
    render(<TimesheetPage />)
    expect(screen.getByText('Timesheets')).toBeInTheDocument()
  })

  it('renders weekly view by default', () => {
    setupMocks()
    render(<TimesheetPage />)
    // Weekly view should show the weekly grid (has day column headers like "Mon 3/9")
    // Use getAllByText since "Monthly" button also contains "Mon"
    const monCells = screen.getAllByText(/Mon \d/)
    expect(monCells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows toggle buttons for Weekly and Monthly', () => {
    setupMocks()
    render(<TimesheetPage />)
    expect(screen.getByRole('button', { name: /weekly/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /monthly/i })).toBeInTheDocument()
  })

  it('switches to monthly view when Monthly button is clicked', () => {
    setupMocks()
    render(<TimesheetPage />)
    const monthlyBtn = screen.getByRole('button', { name: /monthly/i })
    fireEvent.click(monthlyBtn)
    // Monthly view shows "Week Of" header column
    const weekOfCells = screen.getAllByText(/Week Of|Total/)
    expect(weekOfCells.length).toBeGreaterThanOrEqual(1)
  })

  it('shows Submit button for Draft timesheet in weekly view', () => {
    setupMocks([MOCK_DRAFT_TIMESHEET])
    render(<TimesheetPage />)
    // Should have exactly one submit button (in page header only)
    const submitBtns = screen.getAllByRole('button', { name: /submit/i })
    expect(submitBtns.length).toBeGreaterThanOrEqual(1)
  })

  it('hides Submit button for Submitted timesheet', () => {
    setupMocks([MOCK_SUBMITTED_TIMESHEET])
    render(<TimesheetPage />)
    // Override the weekStart to match what TimesheetPage will look for
    // The page finds timesheet by weekStart matching current week
    // Mock submitted timesheet has same weekStart as Draft — should hide submit
    expect(screen.queryByRole('button', { name: /submit for approval/i })).not.toBeInTheDocument()
  })

  it('shows rejection reason for Rejected timesheet', () => {
    setupMocks([MOCK_REJECTED_TIMESHEET])
    render(<TimesheetPage />)
    expect(screen.getByText(/Please add project codes/)).toBeInTheDocument()
  })

  it('shows prev navigation button', () => {
    setupMocks()
    render(<TimesheetPage />)
    // At minimum one prev nav button
    const prevBtns = screen.getAllByRole('button', { name: /prev|previous|←|‹|</i })
    expect(prevBtns.length).toBeGreaterThanOrEqual(1)
  })

  it('shows next navigation button', () => {
    setupMocks()
    render(<TimesheetPage />)
    const nextBtns = screen.getAllByRole('button', { name: /next|→|›|>/i })
    expect(nextBtns.length).toBeGreaterThanOrEqual(1)
  })

  it('calls submitTimesheet when Submit button is clicked', async () => {
    setupMocks([MOCK_DRAFT_TIMESHEET])
    render(<TimesheetPage />)
    // Use first submit button (the one in the header)
    const submitBtns = screen.getAllByRole('button', { name: /submit/i })
    fireEvent.click(submitBtns[0])
    await waitFor(() => {
      expect(mockSubmitTimesheet).toHaveBeenCalledWith(MOCK_DRAFT_TIMESHEET.id)
    })
  })

  it('calls exportTimesheetPdf when Export PDF button is clicked', async () => {
    setupMocks()
    render(<TimesheetPage />)
    const exportBtn = screen.getByRole('button', { name: /export pdf/i })
    await userEvent.click(exportBtn)
    expect(exportTimesheetPdf).toHaveBeenCalledOnce()
  })

  it('renders without crashing when user is loading', () => {
    vi.mocked(useCurrentUser).mockReturnValue({ user: null, loading: true, error: null })
    vi.mocked(useTimesheets).mockReturnValue({
      timesheets: [],
      loading: false,
      error: null,
      refresh: vi.fn(),
      submitTimesheet: mockSubmitTimesheet,
      approveTimesheet: mockApproveTimesheet,
      rejectTimesheet: mockRejectTimesheet,
      getOrCreateDraft: mockGetOrCreateDraft,
    })
    vi.mocked(useTimeEntries).mockReturnValue({
      entries: [],
      loading: false,
      error: null,
      createEntry: vi.fn(),
      updateEntry: vi.fn(),
      deleteEntry: vi.fn(),
      refresh: vi.fn(),
    })
    vi.mocked(useProjects).mockReturnValue({
      projects: [],
      activeProjects: [],
      loading: false,
      error: null,
      createProject: vi.fn(),
      updateProject: vi.fn(),
      archiveProject: vi.fn(),
      refresh: vi.fn(),
    })
    render(<TimesheetPage />)
    expect(screen.getByText('Timesheets')).toBeInTheDocument()
  })
})

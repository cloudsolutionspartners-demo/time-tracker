import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import DashboardPage from '../DashboardPage'

// Mock hooks
vi.mock('../../hooks/useCurrentUser', () => ({
  useCurrentUser: vi.fn(),
}))

vi.mock('../../hooks/useTimeEntries', () => ({
  useTimeEntries: vi.fn(),
}))

vi.mock('../../hooks/useProjects', () => ({
  useProjects: vi.fn(),
}))

vi.mock('../../hooks/useDashboardData', () => ({
  useDashboardData: vi.fn(),
}))

vi.mock('../../services/DataverseService', () => ({
  DataverseService: {
    getTimeEntries: vi.fn(),
  },
}))

// Mock chart components to avoid recharts rendering complexity in unit tests
vi.mock('../../components/charts/HoursPerProjectChart', () => ({
  HoursPerProjectChart: (_props: unknown) => <div data-testid="hours-per-project" />,
}))

vi.mock('../../components/charts/TrendChart', () => ({
  TrendChart: (_props: unknown) => <div data-testid="trend-chart" />,
}))

vi.mock('../../components/charts/BillableSplitChart', () => ({
  BillableSplitChart: (_props: unknown) => <div data-testid="billable-split-chart" />,
}))

vi.mock('../../components/charts/TeamOverviewChart', () => ({
  TeamOverviewChart: (_props: unknown) => <div data-testid="team-overview-chart" />,
}))

import { useCurrentUser } from '../../hooks/useCurrentUser'
import { useTimeEntries } from '../../hooks/useTimeEntries'
import { useProjects } from '../../hooks/useProjects'
import { useDashboardData } from '../../hooks/useDashboardData'
import type { CurrentUser, TimeEntry, Project } from '../../types/DataverseTypes'
import type { DashboardData } from '../../hooks/useDashboardData'

const MOCK_EMPLOYEE: CurrentUser = {
  id: 'user-1',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  role: 'employee',
}

const MOCK_ADMIN: CurrentUser = {
  id: 'admin-1',
  fullName: 'Admin User',
  email: 'admin@example.com',
  role: 'admin',
}

const MOCK_ENTRIES: TimeEntry[] = []
const MOCK_PROJECTS: Project[] = []
const MOCK_DASHBOARD_DATA: DashboardData = {
  hoursPerProject: [],
  trend: [],
  billableSplit: [],
}

function setupMocks(user: CurrentUser | null, loading = false) {
  vi.mocked(useCurrentUser).mockReturnValue({
    user,
    loading,
    error: null,
  })

  vi.mocked(useTimeEntries).mockReturnValue({
    entries: MOCK_ENTRIES,
    loading,
    error: null,
    createEntry: vi.fn(),
    updateEntry: vi.fn(),
    deleteEntry: vi.fn(),
    refresh: vi.fn(),
  })

  vi.mocked(useProjects).mockReturnValue({
    projects: MOCK_PROJECTS,
    activeProjects: MOCK_PROJECTS,
    loading,
    error: null,
    createProject: vi.fn(),
    updateProject: vi.fn(),
    archiveProject: vi.fn(),
    refresh: vi.fn(),
  })

  vi.mocked(useDashboardData as unknown as ReturnType<typeof vi.fn>).mockReturnValue(MOCK_DASHBOARD_DATA)
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('DashboardPage', () => {
  it('renders employee charts when user is employee', () => {
    setupMocks(MOCK_EMPLOYEE)
    render(<DashboardPage />)
    expect(screen.getByTestId('hours-per-project')).toBeInTheDocument()
    expect(screen.getByTestId('trend-chart')).toBeInTheDocument()
    expect(screen.getByTestId('billable-split-chart')).toBeInTheDocument()
  })

  it('does NOT render Team Overview for employee', () => {
    setupMocks(MOCK_EMPLOYEE)
    render(<DashboardPage />)
    expect(screen.queryByText('Team Overview')).not.toBeInTheDocument()
    expect(screen.queryByTestId('team-overview-chart')).not.toBeInTheDocument()
  })

  it('renders Team Overview section for admin', () => {
    setupMocks(MOCK_ADMIN)
    render(<DashboardPage />)
    expect(screen.getByText('Team Overview')).toBeInTheDocument()
    expect(screen.getByTestId('team-overview-chart')).toBeInTheDocument()
  })

  it('renders period selector with from and to date inputs', () => {
    setupMocks(MOCK_EMPLOYEE)
    render(<DashboardPage />)
    const dateInputs = screen.getAllByDisplayValue(/\d{4}-\d{2}-\d{2}/)
    expect(dateInputs.length).toBeGreaterThanOrEqual(2)
  })

  it('shows loading state while data loads', () => {
    setupMocks(MOCK_EMPLOYEE, true)
    render(<DashboardPage />)
    expect(screen.getByText(/loading dashboard/i)).toBeInTheDocument()
  })
})

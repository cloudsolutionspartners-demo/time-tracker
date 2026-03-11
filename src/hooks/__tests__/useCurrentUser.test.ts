import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCurrentUser } from '../useCurrentUser'

// Mock DataverseService
vi.mock('../../services/DataverseService', () => ({
  DataverseService: {
    whoAmI: vi.fn(),
    getCurrentUserWithRoles: vi.fn(),
  },
}))

// Mock dataverse config
vi.mock('../../config/dataverse', () => ({
  ROLE_NAMES: {
    admin: 'Time Tracker Admin',
  },
}))

import { DataverseService } from '../../services/DataverseService'

const mockWhoAmI = vi.mocked(DataverseService.whoAmI)
const mockGetCurrentUserWithRoles = vi.mocked(DataverseService.getCurrentUserWithRoles)

const MOCK_WHO_AM_I = {
  UserId: 'user-123',
  BusinessUnitId: 'bu-456',
  OrganizationId: 'org-789',
}

const MOCK_ADMIN_USER = {
  fullname: 'Jane Admin',
  internalemailaddress: 'jane@contoso.com',
  systemuserroles_association: [{ name: 'Time Tracker Admin' }, { name: 'Basic User' }],
}

const MOCK_EMPLOYEE_USER = {
  fullname: 'John Employee',
  internalemailaddress: 'john@contoso.com',
  systemuserroles_association: [{ name: 'Basic User' }],
}

describe('useCurrentUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns loading=true initially', () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockResolvedValue(MOCK_ADMIN_USER)

    const { result } = renderHook(() => useCurrentUser())

    expect(result.current.loading).toBe(true)
    expect(result.current.user).toBeNull()
    expect(result.current.error).toBeNull()
  })

  it('returns loading=false after fetch completes', async () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockResolvedValue(MOCK_ADMIN_USER)

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))
  })

  it('calls DataverseService.whoAmI() on mount', async () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockResolvedValue(MOCK_EMPLOYEE_USER)

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(mockWhoAmI).toHaveBeenCalledTimes(1)
  })

  it('uses UserId from WhoAmI to call getCurrentUserWithRoles', async () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockResolvedValue(MOCK_EMPLOYEE_USER)

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(mockGetCurrentUserWithRoles).toHaveBeenCalledWith('user-123')
  })

  it('returns role="admin" when user has Time Tracker Admin role', async () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockResolvedValue(MOCK_ADMIN_USER)

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.user?.role).toBe('admin')
  })

  it('returns role="employee" when user has no admin role', async () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockResolvedValue(MOCK_EMPLOYEE_USER)

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.user?.role).toBe('employee')
  })

  it('returns error string when DataverseService.whoAmI throws', async () => {
    mockWhoAmI.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe('Network error')
    expect(result.current.user).toBeNull()
  })

  it('returns error string when getCurrentUserWithRoles throws', async () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockRejectedValue(new Error('Roles fetch failed'))

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe('Roles fetch failed')
    expect(result.current.user).toBeNull()
  })

  it('returns CurrentUser object with id, fullName, email, role on success', async () => {
    mockWhoAmI.mockResolvedValue(MOCK_WHO_AM_I)
    mockGetCurrentUserWithRoles.mockResolvedValue(MOCK_ADMIN_USER)

    const { result } = renderHook(() => useCurrentUser())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.user).toEqual({
      id: 'user-123',
      fullName: 'Jane Admin',
      email: 'jane@contoso.com',
      role: 'admin',
    })
  })
})

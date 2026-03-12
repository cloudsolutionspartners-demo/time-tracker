import { renderHook, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useTimeEntries } from '../useTimeEntries'

// Mock DataverseService
vi.mock('../../services/DataverseService', () => ({
  DataverseService: {
    getTimeEntries: vi.fn(),
    createTimeEntry: vi.fn(),
    updateTimeEntry: vi.fn(),
    deleteTimeEntry: vi.fn(),
  },
}))

// Mock dataverse config
vi.mock('../../config/dataverse', () => ({
  COLUMNS: {
    timeEntry: {
      timerStart: 'cr_tt_timerstart',
      projectId: 'cr_tt_projectid',
      date: 'cr_tt_date',
      hours: 'cr_tt_hours',
      description: 'cr_tt_description',
      isBillable: 'cr_tt_isbillable',
      ownerId: 'cr_tt_ownerid',
    },
  },
}))

import { DataverseService } from '../../services/DataverseService'

const mockGetTimeEntries = vi.mocked(DataverseService.getTimeEntries)
const mockCreateTimeEntry = vi.mocked(DataverseService.createTimeEntry)
const mockUpdateTimeEntry = vi.mocked(DataverseService.updateTimeEntry)
const mockDeleteTimeEntry = vi.mocked(DataverseService.deleteTimeEntry)

const MOCK_ENTRY = {
  id: 'entry-1',
  projectId: 'proj-1',
  date: '2026-03-12',
  hours: 2.5,
  description: 'Work done',
  isBillable: true,
  timerStart: null,
  ownerId: 'user-123',
  createdOn: '2026-03-12T09:00:00.000Z',
}

const MOCK_ENTRY_2 = {
  id: 'entry-2',
  projectId: 'proj-2',
  date: '2026-03-12',
  hours: 1.0,
  description: null,
  isBillable: false,
  timerStart: null,
  ownerId: 'user-123',
  createdOn: '2026-03-12T10:00:00.000Z',
}

describe('useTimeEntries', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetTimeEntries.mockResolvedValue({ value: [MOCK_ENTRY, MOCK_ENTRY_2] })
    mockCreateTimeEntry.mockResolvedValue(undefined)
    mockUpdateTimeEntry.mockResolvedValue(undefined)
    mockDeleteTimeEntry.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns loading=true initially when userId provided', () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    expect(result.current.loading).toBe(true)
    expect(result.current.entries).toEqual([])
    expect(result.current.error).toBeNull()
  })

  it('returns loading=false after fetch completes', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))
  })

  it('populates entries from getTimeEntries response', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.entries).toEqual([MOCK_ENTRY, MOCK_ENTRY_2])
  })

  it('does not fetch when userId is null', () => {
    const { result } = renderHook(() => useTimeEntries(null))

    expect(mockGetTimeEntries).not.toHaveBeenCalled()
    expect(result.current.entries).toEqual([])
    expect(result.current.loading).toBe(false)
  })

  it('uses correct OData filter: _ownerid_value and timerStart eq null', async () => {
    renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(mockGetTimeEntries).toHaveBeenCalled())

    const filterArg = mockGetTimeEntries.mock.calls[0][0]
    expect(filterArg).toContain('_ownerid_value eq user-123')
    expect(filterArg).toContain('cr_tt_timerstart')
    expect(filterArg).toContain('eq null')
  })

  it('sets error when getTimeEntries throws', async () => {
    mockGetTimeEntries.mockRejectedValue(new Error('Fetch failed'))

    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe('Fetch failed')
    expect(result.current.entries).toEqual([])
  })

  it('createEntry calls DataverseService.createTimeEntry with correct data', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    const newEntryData = {
      projectId: 'proj-3',
      date: '2026-03-12',
      hours: 3.0,
      description: 'New work',
      isBillable: true,
      timerStart: null,
      ownerId: 'user-123',
    }

    await act(async () => {
      await result.current.createEntry(newEntryData)
    })

    expect(mockCreateTimeEntry).toHaveBeenCalledOnce()
    expect(mockCreateTimeEntry).toHaveBeenCalledWith(newEntryData)
  })

  it('createEntry triggers a refresh (re-fetches entries)', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    const callCountBefore = mockGetTimeEntries.mock.calls.length

    await act(async () => {
      await result.current.createEntry({
        projectId: 'proj-3',
        date: '2026-03-12',
        hours: 1.0,
        description: null,
        isBillable: false,
        timerStart: null,
        ownerId: 'user-123',
      })
    })

    await waitFor(() =>
      expect(mockGetTimeEntries.mock.calls.length).toBeGreaterThan(callCountBefore),
    )
  })

  it('updateEntry calls DataverseService.updateTimeEntry with id and partial data', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.updateEntry('entry-1', { hours: 3.5, description: 'Updated' })
    })

    expect(mockUpdateTimeEntry).toHaveBeenCalledOnce()
    expect(mockUpdateTimeEntry).toHaveBeenCalledWith('entry-1', {
      hours: 3.5,
      description: 'Updated',
    })
  })

  it('updateEntry triggers a refresh (re-fetches entries)', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    const callCountBefore = mockGetTimeEntries.mock.calls.length

    await act(async () => {
      await result.current.updateEntry('entry-1', { hours: 2.0 })
    })

    await waitFor(() =>
      expect(mockGetTimeEntries.mock.calls.length).toBeGreaterThan(callCountBefore),
    )
  })

  it('deleteEntry calls DataverseService.deleteTimeEntry with id', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.deleteEntry('entry-1')
    })

    expect(mockDeleteTimeEntry).toHaveBeenCalledOnce()
    expect(mockDeleteTimeEntry).toHaveBeenCalledWith('entry-1')
  })

  it('deleteEntry triggers a refresh (re-fetches entries)', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    const callCountBefore = mockGetTimeEntries.mock.calls.length

    await act(async () => {
      await result.current.deleteEntry('entry-1')
    })

    await waitFor(() =>
      expect(mockGetTimeEntries.mock.calls.length).toBeGreaterThan(callCountBefore),
    )
  })

  it('refresh() triggers re-fetch', async () => {
    const { result } = renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    const callCountBefore = mockGetTimeEntries.mock.calls.length

    act(() => {
      result.current.refresh()
    })

    await waitFor(() =>
      expect(mockGetTimeEntries.mock.calls.length).toBeGreaterThan(callCountBefore),
    )
  })

  it('excludes timer entries from results (filter includes timerStart eq null)', async () => {
    renderHook(() => useTimeEntries('user-123'))

    await waitFor(() => expect(mockGetTimeEntries).toHaveBeenCalled())

    // Verify the filter ensures only completed entries are returned
    const filterArg = mockGetTimeEntries.mock.calls[0][0]
    // Must exclude active timer entries
    expect(filterArg).toMatch(/cr_tt_timerstart.*eq null|eq null.*cr_tt_timerstart/)
  })
})

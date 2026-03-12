import { renderHook, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useTimer } from '../useTimer'

// Mock DataverseService
vi.mock('../../services/DataverseService', () => ({
  DataverseService: {
    getTimeEntries: vi.fn(),
    createTimeEntry: vi.fn(),
    updateTimeEntry: vi.fn(),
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

const MOCK_USER = {
  id: 'user-123',
  fullName: 'Jane Test',
  email: 'jane@test.com',
  role: 'employee' as const,
}

const MOCK_TIMER_ENTRY = {
  id: 'entry-abc',
  projectId: 'proj-1',
  date: '2026-03-12',
  hours: 0,
  description: null,
  isBillable: false,
  timerStart: '2026-03-12T10:00:00.000Z',
  ownerId: 'user-123',
  createdOn: '2026-03-12T10:00:00.000Z',
}

describe('useTimer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Default: no open timer
    mockGetTimeEntries.mockResolvedValue({ value: [] })
    mockCreateTimeEntry.mockResolvedValue(undefined)
    mockUpdateTimeEntry.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('initializes with isRunning=false when no open timer', async () => {
    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(mockGetTimeEntries).toHaveBeenCalled())

    expect(result.current.isRunning).toBe(false)
    expect(result.current.elapsedSeconds).toBe(0)
    expect(result.current.activeEntry).toBeNull()
    expect(result.current.error).toBeNull()
  })

  it('does not query Dataverse when user is null', () => {
    renderHook(() => useTimer(null))

    expect(mockGetTimeEntries).not.toHaveBeenCalled()
    expect(mockCreateTimeEntry).not.toHaveBeenCalled()
  })

  it('resumes open timer on mount with correct elapsedSeconds', async () => {
    // Timer started 90 seconds ago
    const timerStart = new Date(Date.now() - 90_000).toISOString()
    const openEntry = { ...MOCK_TIMER_ENTRY, timerStart }
    mockGetTimeEntries.mockResolvedValue({ value: [openEntry] })

    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(result.current.isRunning).toBe(true))

    // Should be approximately 90 seconds
    expect(result.current.elapsedSeconds).toBeGreaterThanOrEqual(89)
    expect(result.current.elapsedSeconds).toBeLessThanOrEqual(92)
    expect(result.current.activeEntry).toEqual(openEntry)
  })

  it('uses correct filter when querying for open timer on mount', async () => {
    renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(mockGetTimeEntries).toHaveBeenCalled())

    const filterArg = mockGetTimeEntries.mock.calls[0][0]
    expect(filterArg).toContain('cr_tt_timerstart')
    expect(filterArg).toContain('ne null')
    expect(filterArg).toContain('user-123')
  })

  it('start() creates a TimeEntry with timerStart set', async () => {
    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(mockGetTimeEntries).toHaveBeenCalled())

    // After start, getTimeEntries is called again to fetch the new entry
    mockGetTimeEntries.mockResolvedValue({ value: [MOCK_TIMER_ENTRY] })

    await act(async () => {
      await result.current.start('proj-1', false)
    })

    expect(mockCreateTimeEntry).toHaveBeenCalledOnce()
    const createArg = mockCreateTimeEntry.mock.calls[0][0]
    expect(createArg.timerStart).toBeTruthy()
    expect(createArg.projectId).toBe('proj-1')
    expect(createArg.isBillable).toBe(false)
    expect(createArg.ownerId).toBe('user-123')
  })

  it('start() sets isRunning=true after creating entry', async () => {
    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(mockGetTimeEntries).toHaveBeenCalled())

    mockGetTimeEntries.mockResolvedValue({ value: [MOCK_TIMER_ENTRY] })

    await act(async () => {
      await result.current.start('proj-1', false)
    })

    expect(result.current.isRunning).toBe(true)
  })

  it('start() auto-stops existing open timer before creating new one', async () => {
    // Mount with open timer
    mockGetTimeEntries.mockResolvedValue({ value: [MOCK_TIMER_ENTRY] })

    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(result.current.isRunning).toBe(true))

    // Reset mock — now starting a new timer
    const newEntry = { ...MOCK_TIMER_ENTRY, id: 'entry-new', projectId: 'proj-2' }
    mockGetTimeEntries.mockResolvedValue({ value: [newEntry] })

    await act(async () => {
      await result.current.start('proj-2', true)
    })

    // updateTimeEntry should have been called to stop the existing timer
    expect(mockUpdateTimeEntry).toHaveBeenCalledWith(
      MOCK_TIMER_ENTRY.id,
      expect.objectContaining({ timerStart: null }),
    )

    // createTimeEntry should have been called for the new timer
    expect(mockCreateTimeEntry).toHaveBeenCalledOnce()
    const createArg = mockCreateTimeEntry.mock.calls[0][0]
    expect(createArg.projectId).toBe('proj-2')
  })

  it('stop() calculates hours from timerStart to now', async () => {
    // Start with open timer from 3600 seconds ago (1 hour)
    const timerStart = new Date(Date.now() - 3_600_000).toISOString()
    const openEntry = { ...MOCK_TIMER_ENTRY, timerStart }
    mockGetTimeEntries.mockResolvedValue({ value: [openEntry] })

    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(result.current.isRunning).toBe(true))

    await act(async () => {
      await result.current.stop('Worked on feature X')
    })

    expect(mockUpdateTimeEntry).toHaveBeenCalledOnce()
    const updateArg = mockUpdateTimeEntry.mock.calls[0][1]
    expect(updateArg.hours).toBeGreaterThanOrEqual(0.99)
    expect(updateArg.hours).toBeLessThanOrEqual(1.01)
    expect(updateArg.description).toBe('Worked on feature X')
    expect(updateArg.timerStart).toBeNull()
  })

  it('stop() applies minimum hours floor of 0.02 for very short timers', async () => {
    // Timer started only 10 seconds ago
    const timerStart = new Date(Date.now() - 10_000).toISOString()
    const openEntry = { ...MOCK_TIMER_ENTRY, timerStart }
    mockGetTimeEntries.mockResolvedValue({ value: [openEntry] })

    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(result.current.isRunning).toBe(true))

    await act(async () => {
      await result.current.stop('Quick fix')
    })

    const updateArg = mockUpdateTimeEntry.mock.calls[0][1]
    expect(updateArg.hours).toBe(0.02)
  })

  it('stop() sets isRunning=false and clears activeEntry', async () => {
    const openEntry = { ...MOCK_TIMER_ENTRY }
    mockGetTimeEntries.mockResolvedValue({ value: [openEntry] })

    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(result.current.isRunning).toBe(true))

    await act(async () => {
      await result.current.stop('Done')
    })

    expect(result.current.isRunning).toBe(false)
    expect(result.current.activeEntry).toBeNull()
    expect(result.current.elapsedSeconds).toBe(0)
  })

  it('elapsedSeconds increments when timer is running (real timers)', async () => {
    // Use a timerStart from 5 seconds ago to verify elapsed is calculated
    const timerStart = new Date(Date.now() - 5_000).toISOString()
    const openEntry = { ...MOCK_TIMER_ENTRY, timerStart }
    mockGetTimeEntries.mockResolvedValue({ value: [openEntry] })

    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(result.current.isRunning).toBe(true))

    // elapsedSeconds should reflect ~5 seconds already elapsed
    expect(result.current.elapsedSeconds).toBeGreaterThanOrEqual(4)

    // Wait another second for interval to fire
    await new Promise((resolve) => setTimeout(resolve, 1100))
    expect(result.current.elapsedSeconds).toBeGreaterThanOrEqual(5)
  })

  it('sets error when createTimeEntry fails', async () => {
    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(mockGetTimeEntries).toHaveBeenCalled())

    mockCreateTimeEntry.mockRejectedValue(new Error('Network error'))

    await act(async () => {
      await result.current.start('proj-1', false)
    })

    expect(result.current.error).toBe('Network error')
  })

  it('sets error when stop updateTimeEntry fails', async () => {
    const openEntry = { ...MOCK_TIMER_ENTRY }
    mockGetTimeEntries.mockResolvedValue({ value: [openEntry] })

    const { result } = renderHook(() => useTimer(MOCK_USER))

    await waitFor(() => expect(result.current.isRunning).toBe(true))

    mockUpdateTimeEntry.mockRejectedValue(new Error('Update failed'))

    await act(async () => {
      await result.current.stop('test')
    })

    expect(result.current.error).toBe('Update failed')
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useTimesheets } from '../useTimesheets'
import { DataverseService } from '../../services/DataverseService'
import type { Timesheet } from '../../types/DataverseTypes'

vi.mock('../../services/DataverseService', () => ({
  DataverseService: {
    getTimesheets: vi.fn(),
    createTimesheet: vi.fn(),
    updateTimesheet: vi.fn(),
  },
}))

const mockGetTimesheets = vi.mocked(DataverseService.getTimesheets)
const mockCreateTimesheet = vi.mocked(DataverseService.createTimesheet)
const mockUpdateTimesheet = vi.mocked(DataverseService.updateTimesheet)

const draftTimesheet: Timesheet = {
  id: 'ts-001',
  weekStart: '2026-03-09',
  status: 'Draft',
  submittedBy: null,
  approvedBy: null,
  rejectionReason: null,
  ownerId: 'user-123',
  createdOn: '2026-03-09T00:00:00Z',
}

const submittedTimesheet: Timesheet = {
  ...draftTimesheet,
  id: 'ts-002',
  status: 'Submitted',
  submittedBy: 'user-123',
}

beforeEach(() => {
  vi.clearAllMocks()
  mockGetTimesheets.mockResolvedValue({ value: [draftTimesheet] })
  mockCreateTimesheet.mockResolvedValue(undefined)
  mockUpdateTimesheet.mockResolvedValue(undefined)
})

describe('useTimesheets - initial fetch', () => {
  it('fetches timesheets on mount with owner filter', async () => {
    const { result } = renderHook(() => useTimesheets('user-123'))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(mockGetTimesheets).toHaveBeenCalledWith(
      expect.stringContaining('user-123'),
    )
    expect(result.current.timesheets).toHaveLength(1)
    expect(result.current.timesheets[0]).toEqual(draftTimesheet)
    expect(result.current.error).toBeNull()
  })

  it('does not fetch when userId is null', async () => {
    const { result } = renderHook(() => useTimesheets(null))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(mockGetTimesheets).not.toHaveBeenCalled()
    expect(result.current.timesheets).toHaveLength(0)
  })
})

describe('useTimesheets - submitTimesheet', () => {
  it('calls updateTimesheet with status Submitted and submittedBy', async () => {
    const { result } = renderHook(() => useTimesheets('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.submitTimesheet('ts-001')
    })

    expect(mockUpdateTimesheet).toHaveBeenCalledWith('ts-001', {
      status: 'Submitted',
      submittedBy: 'user-123',
    })
    // Should trigger a refresh
    expect(mockGetTimesheets).toHaveBeenCalledTimes(2)
  })
})

describe('useTimesheets - approveTimesheet', () => {
  it('calls updateTimesheet with status Approved and approvedBy', async () => {
    const { result } = renderHook(() => useTimesheets('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.approveTimesheet('ts-001')
    })

    expect(mockUpdateTimesheet).toHaveBeenCalledWith('ts-001', {
      status: 'Approved',
      approvedBy: 'user-123',
    })
    expect(mockGetTimesheets).toHaveBeenCalledTimes(2)
  })
})

describe('useTimesheets - rejectTimesheet', () => {
  it('calls updateTimesheet with status Rejected and rejectionReason', async () => {
    const { result } = renderHook(() => useTimesheets('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.rejectTimesheet('ts-001', 'Missing entries')
    })

    expect(mockUpdateTimesheet).toHaveBeenCalledWith('ts-001', {
      status: 'Rejected',
      rejectionReason: 'Missing entries',
    })
    expect(mockGetTimesheets).toHaveBeenCalledTimes(2)
  })
})

describe('useTimesheets - getOrCreateDraft', () => {
  it('returns existing Draft timesheet if found', async () => {
    mockGetTimesheets
      .mockResolvedValueOnce({ value: [draftTimesheet] }) // initial fetch
      .mockResolvedValueOnce({ value: [draftTimesheet] }) // getOrCreateDraft query

    const { result } = renderHook(() => useTimesheets('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    let returned: Timesheet | undefined
    await act(async () => {
      returned = await result.current.getOrCreateDraft('2026-03-09', 'user-123')
    })

    expect(mockCreateTimesheet).not.toHaveBeenCalled()
    expect(returned).toEqual(draftTimesheet)
  })

  it('creates new Draft if none found for that week', async () => {
    mockGetTimesheets
      .mockResolvedValueOnce({ value: [draftTimesheet] }) // initial fetch
      .mockResolvedValueOnce({ value: [] })              // getOrCreateDraft query — not found
      .mockResolvedValueOnce({ value: [draftTimesheet] }) // re-query after create

    const { result } = renderHook(() => useTimesheets('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    let returned: Timesheet | undefined
    await act(async () => {
      returned = await result.current.getOrCreateDraft('2026-03-09', 'user-123')
    })

    expect(mockCreateTimesheet).toHaveBeenCalledWith({
      weekStart: '2026-03-09',
      status: 'Draft',
      ownerId: 'user-123',
      submittedBy: null,
      approvedBy: null,
      rejectionReason: null,
    })
    expect(returned).toEqual(draftTimesheet)
  })

  it('returns submitted timesheet when already submitted', async () => {
    mockGetTimesheets
      .mockResolvedValueOnce({ value: [submittedTimesheet] }) // initial fetch
      .mockResolvedValueOnce({ value: [submittedTimesheet] }) // getOrCreateDraft query

    const { result } = renderHook(() => useTimesheets('user-123'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    let returned: Timesheet | undefined
    await act(async () => {
      returned = await result.current.getOrCreateDraft('2026-03-09', 'user-123')
    })

    expect(mockCreateTimesheet).not.toHaveBeenCalled()
    expect(returned).toEqual(submittedTimesheet)
  })
})

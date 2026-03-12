import { useState, useEffect, useCallback } from 'react'
import type { Timesheet } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'
import { COLUMNS } from '../config/dataverse'

interface UseTimesheetsResult {
  timesheets: Timesheet[]
  loading: boolean
  error: string | null
  refresh: () => void
  submitTimesheet: (id: string) => Promise<void>
  approveTimesheet: (id: string) => Promise<void>
  rejectTimesheet: (id: string, reason: string) => Promise<void>
  getOrCreateDraft: (weekStart: string, ownerId: string) => Promise<Timesheet>
}

export function useTimesheets(userId: string | null): UseTimesheetsResult {
  const [timesheets, setTimesheets] = useState<Timesheet[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    if (!userId) return

    let cancelled = false
    setLoading(true)

    async function fetchTimesheets() {
      try {
        const filter = `_ownerid_value eq ${userId}`
        const result = await DataverseService.getTimesheets(filter)

        if (cancelled) return

        setTimesheets(result.value)
        setError(null)
      } catch (err) {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
        setTimesheets([])
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchTimesheets()

    return () => {
      cancelled = true
    }
  }, [userId, refreshToken])

  const refresh = useCallback(() => {
    setRefreshToken((prev) => prev + 1)
  }, [])

  const submitTimesheet = useCallback(
    async (id: string): Promise<void> => {
      await DataverseService.updateTimesheet(id, {
        status: 'Submitted',
        submittedBy: userId,
      })
      setRefreshToken((prev) => prev + 1)
    },
    [userId],
  )

  const approveTimesheet = useCallback(
    async (id: string): Promise<void> => {
      await DataverseService.updateTimesheet(id, {
        status: 'Approved',
        approvedBy: userId,
      })
      setRefreshToken((prev) => prev + 1)
    },
    [userId],
  )

  const rejectTimesheet = useCallback(
    async (id: string, reason: string): Promise<void> => {
      await DataverseService.updateTimesheet(id, {
        status: 'Rejected',
        rejectionReason: reason,
      })
      setRefreshToken((prev) => prev + 1)
    },
    [],
  )

  const getOrCreateDraft = useCallback(
    async (weekStart: string, ownerId: string): Promise<Timesheet> => {
      const filter = `${COLUMNS.timesheet.weekStart} eq '${weekStart}' and _ownerid_value eq ${ownerId}`
      const result = await DataverseService.getTimesheets(filter)

      if (result.value.length > 0) {
        return result.value[0]
      }

      await DataverseService.createTimesheet({
        weekStart,
        status: 'Draft',
        ownerId,
        submittedBy: null,
        approvedBy: null,
        rejectionReason: null,
      })

      const created = await DataverseService.getTimesheets(filter)
      return created.value[0]
    },
    [],
  )

  return {
    timesheets,
    loading,
    error,
    refresh,
    submitTimesheet,
    approveTimesheet,
    rejectTimesheet,
    getOrCreateDraft,
  }
}

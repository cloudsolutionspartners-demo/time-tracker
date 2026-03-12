import { useState, useEffect, useCallback } from 'react'
import type { TimeEntry } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'
import { COLUMNS } from '../config/dataverse'

interface UseTimeEntriesResult {
  entries: TimeEntry[]
  loading: boolean
  error: string | null
  createEntry: (data: Omit<TimeEntry, 'id' | 'createdOn'>) => Promise<void>
  updateEntry: (id: string, data: Partial<TimeEntry>) => Promise<void>
  deleteEntry: (id: string) => Promise<void>
  refresh: () => void
}

export function useTimeEntries(userId: string | null): UseTimeEntriesResult {
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    if (!userId) return

    let cancelled = false
    setLoading(true)

    async function fetchEntries() {
      try {
        // Filter: only current user's entries, exclude active timer entries (timerStart eq null)
        const filter = `_ownerid_value eq ${userId} and ${COLUMNS.timeEntry.timerStart} eq null`
        const result = await DataverseService.getTimeEntries(filter)

        if (cancelled) return

        setEntries(result.value)
        setError(null)
      } catch (err) {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
        setEntries([])
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchEntries()

    return () => {
      cancelled = true
    }
  }, [userId, refreshToken])

  const refresh = useCallback(() => {
    setRefreshToken((prev) => prev + 1)
  }, [])

  const createEntry = useCallback(
    async (data: Omit<TimeEntry, 'id' | 'createdOn'>): Promise<void> => {
      await DataverseService.createTimeEntry(data)
      setRefreshToken((prev) => prev + 1)
    },
    [],
  )

  const updateEntry = useCallback(
    async (id: string, data: Partial<TimeEntry>): Promise<void> => {
      await DataverseService.updateTimeEntry(id, data)
      setRefreshToken((prev) => prev + 1)
    },
    [],
  )

  const deleteEntry = useCallback(
    async (id: string): Promise<void> => {
      await DataverseService.deleteTimeEntry(id)
      setRefreshToken((prev) => prev + 1)
    },
    [],
  )

  return { entries, loading, error, createEntry, updateEntry, deleteEntry, refresh }
}

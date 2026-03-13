import { useState, useEffect, useCallback, useRef } from 'react'
import type { CurrentUser, TimeEntry } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'
import { COLUMNS } from '../config/dataverse'

export interface UseTimerResult {
  isRunning: boolean
  elapsedSeconds: number
  activeEntry: TimeEntry | null
  start: (projectId: string, isBillable: boolean) => Promise<void>
  stop: (description: string) => Promise<void>
  error: string | null
}

export function useTimer(user: CurrentUser | null): UseTimerResult {
  const [isRunning, setIsRunning] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [activeEntry, setActiveEntry] = useState<TimeEntry | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Ref to track the start time for interval ticks — stays in sync with activeEntry
  const startMsRef = useRef<number | null>(null)
  // Ref for activeEntry to access latest value in callbacks without stale closures
  const activeEntryRef = useRef<TimeEntry | null>(null)
  useEffect(() => {
    activeEntryRef.current = activeEntry
  }, [activeEntry])

  // Build filter for open timers belonging to this user
  function buildOpenTimerFilter(userId: string): string {
    return `${COLUMNS.timeEntry.timerStart} ne null and _ownerid_value eq ${userId}`
  }

  // Fetch current open timer entry for this user
  async function fetchOpenTimer(userId: string): Promise<TimeEntry | null> {
    const result = await DataverseService.getTimeEntries(buildOpenTimerFilter(userId))
    return result.value[0] ?? null
  }

  // On mount: check for existing open timer and resume if found
  useEffect(() => {
    if (!user) return

    let cancelled = false

    async function checkForOpenTimer() {
      try {
        const openEntry = await fetchOpenTimer(user!.id)
        if (cancelled) return

        if (openEntry && openEntry.timerStart) {
          const startMs = new Date(openEntry.timerStart).getTime()
          startMsRef.current = startMs
          setActiveEntry(openEntry)
          setElapsedSeconds(Math.floor((Date.now() - startMs) / 1000))
          setIsRunning(true)
        }
      } catch (err) {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
      }
    }

    checkForOpenTimer()

    return () => {
      cancelled = true
    }
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Interval: tick every second when timer is running
  useEffect(() => {
    if (!isRunning || startMsRef.current === null) return

    const startMs = startMsRef.current

    // Immediate first tick
    setElapsedSeconds(Math.floor((Date.now() - startMs) / 1000))

    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startMs) / 1000))
    }, 1000)

    return () => {
      clearInterval(interval)
    }
  }, [isRunning])

  const start = useCallback(
    async (projectId: string, isBillable: boolean): Promise<void> => {
      if (!user) return

      try {
        // Auto-stop any existing open timer (pitfall 3 prevention)
        // Use activeEntry from ref for latest value, or re-fetch to be safe
        const currentActive = activeEntryRef.current
        if (currentActive) {
          // We already know about it — stop it directly
          await DataverseService.updateTimeEntry(currentActive.id, {
            hours: 0,
            timerStart: null,
          })
        } else {
          // No active entry in state — check Dataverse for orphaned timer
          const orphan = await fetchOpenTimer(user.id)
          if (orphan) {
            await DataverseService.updateTimeEntry(orphan.id, {
              hours: 0,
              timerStart: null,
            })
          }
        }

        // Create new timer entry
        const timerStart = new Date().toISOString()
        await DataverseService.createTimeEntry({
          projectId,
          date: new Date().toISOString().split('T')[0],
          hours: 0,
          description: null,
          isBillable,
          timerStart,
          ownerId: user.id,
        })

        // Re-fetch to get the server-assigned ID
        const newEntry = await fetchOpenTimer(user.id)
        if (newEntry && newEntry.timerStart) {
          const startMs = new Date(newEntry.timerStart).getTime()
          startMsRef.current = startMs
          setActiveEntry(newEntry)
          setElapsedSeconds(Math.floor((Date.now() - startMs) / 1000))
          setIsRunning(true)
          setError(null)
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
      }
    },
    [user], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const stop = useCallback(
    async (description: string): Promise<void> => {
      const entry = activeEntryRef.current
      if (!entry || startMsRef.current === null) return

      try {
        const rawHours = (Date.now() - startMsRef.current) / 3_600_000
        const hours = Math.max(0.02, Math.round(rawHours * 100) / 100)

        await DataverseService.updateTimeEntry(entry.id, {
          hours,
          description,
          timerStart: null,
        })

        startMsRef.current = null
        setIsRunning(false)
        setActiveEntry(null)
        setElapsedSeconds(0)
        setError(null)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
      }
    },
    [],
  )

  return { isRunning, elapsedSeconds, activeEntry, start, stop, error }
}

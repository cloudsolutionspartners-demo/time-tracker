import { useState, useEffect } from 'react'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { DataverseService } from '../services/DataverseService'
import { COLUMNS } from '../config/dataverse'
import type { Timesheet } from '../types/DataverseTypes'
import { ApprovalQueue } from '../components/ApprovalQueue'

export default function ApprovalPage() {
  const { user, loading: userLoading } = useCurrentUser()
  const [timesheets, setTimesheets] = useState<Timesheet[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    if (!user || user.role !== 'admin') return

    let cancelled = false
    setLoading(true)

    async function fetchSubmittedTimesheets() {
      try {
        const filter = `${COLUMNS.timesheet.status} eq 'Submitted'`
        const result = await DataverseService.getTimesheets(filter)
        if (cancelled) return
        setTimesheets(result.value)
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Failed to load timesheets')
        setTimesheets([])
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchSubmittedTimesheets()

    return () => {
      cancelled = true
    }
  }, [user, refreshToken])

  if (userLoading) {
    return <div className="page-loading">Loading...</div>
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="access-denied">
        Access denied. This page is only available to administrators.
      </div>
    )
  }

  async function handleApprove(id: string): Promise<void> {
    await DataverseService.updateTimesheet(id, {
      status: 'Approved',
      approvedBy: user!.id,
    })
    setRefreshToken((prev) => prev + 1)
  }

  async function handleReject(id: string, reason: string): Promise<void> {
    await DataverseService.updateTimesheet(id, {
      status: 'Rejected',
      rejectionReason: reason,
    })
    setRefreshToken((prev) => prev + 1)
  }

  return (
    <div className="approval-page">
      <h1>Approval Queue</h1>
      {error && <div className="error-message">{error}</div>}
      <ApprovalQueue
        timesheets={timesheets}
        currentUserId={user.id}
        onApprove={handleApprove}
        onReject={handleReject}
        loading={loading}
      />
    </div>
  )
}

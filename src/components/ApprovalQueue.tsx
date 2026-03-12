import { useState } from 'react'
import type { Timesheet } from '../types/DataverseTypes'
import { formatWeekRange } from '../utils/dateUtils'

interface ApprovalQueueProps {
  timesheets: Timesheet[]
  currentUserId: string
  onApprove: (id: string) => Promise<void>
  onReject: (id: string, reason: string) => Promise<void>
  loading: boolean
}

export function ApprovalQueue({
  timesheets,
  currentUserId,
  onApprove,
  onReject,
  loading,
}: ApprovalQueueProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Filter out own timesheets (no self-approval) and only show Submitted
  const filteredTimesheets = timesheets.filter(
    (ts) => ts.ownerId !== currentUserId && ts.status === 'Submitted',
  )

  if (loading) {
    return <div className="approval-queue-loading">Loading...</div>
  }

  if (filteredTimesheets.length === 0) {
    return (
      <div className="approval-queue approval-queue--empty">
        No timesheets awaiting approval
      </div>
    )
  }

  async function handleApprove(id: string) {
    setActionError(null)
    setActionLoading(id)
    try {
      await onApprove(id)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to approve timesheet')
    } finally {
      setActionLoading(null)
    }
  }

  async function handleRejectConfirm(id: string) {
    if (!rejectionReason.trim()) return
    setActionError(null)
    setActionLoading(id)
    try {
      await onReject(id, rejectionReason)
      setRejectingId(null)
      setRejectionReason('')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reject timesheet')
    } finally {
      setActionLoading(null)
    }
  }

  function handleRejectCancel() {
    setRejectingId(null)
    setRejectionReason('')
  }

  return (
    <div className="approval-queue">
      {actionError && <div className="approval-error">{actionError}</div>}
      {filteredTimesheets.map((ts) => {
        const weekStartDate = new Date(ts.weekStart + 'T00:00:00')
        const weekRange = formatWeekRange(weekStartDate)
        const isRejecting = rejectingId === ts.id
        const isActionLoading = actionLoading === ts.id

        return (
          <div key={ts.id} className="approval-item">
            <div className="approval-item-info">
              <span className="approval-employee">Employee: {ts.ownerId}</span>
              <span className="approval-week">Week of: {weekRange}</span>
              <span className={`status-badge status-badge--${ts.status.toLowerCase()}`}>
                {ts.status}
              </span>
            </div>

            {!isRejecting && (
              <div className="approval-item-actions">
                <button
                  className="btn-approve"
                  onClick={() => handleApprove(ts.id)}
                  disabled={isActionLoading}
                >
                  Approve
                </button>
                <button
                  className="btn-reject"
                  onClick={() => {
                    setRejectingId(ts.id)
                    setRejectionReason('')
                  }}
                  disabled={isActionLoading}
                >
                  Reject
                </button>
              </div>
            )}

            {isRejecting && (
              <div className="rejection-form">
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter rejection reason..."
                  rows={3}
                />
                <div className="rejection-form-actions">
                  <button
                    onClick={() => handleRejectConfirm(ts.id)}
                    disabled={!rejectionReason.trim() || isActionLoading}
                  >
                    Confirm Reject
                  </button>
                  <button onClick={handleRejectCancel} disabled={isActionLoading}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

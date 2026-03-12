import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ApprovalQueue } from '../ApprovalQueue'
import type { Timesheet } from '../../types/DataverseTypes'

const ADMIN_ID = 'admin-001'

const SUBMITTED_TIMESHEETS: Timesheet[] = [
  {
    id: 'ts-1',
    weekStart: '2026-03-02',
    status: 'Submitted',
    submittedBy: 'emp-001',
    approvedBy: null,
    rejectionReason: null,
    ownerId: 'emp-001',
    createdOn: '2026-03-02',
  },
  {
    id: 'ts-2',
    weekStart: '2026-03-09',
    status: 'Submitted',
    submittedBy: 'emp-002',
    approvedBy: null,
    rejectionReason: null,
    ownerId: 'emp-002',
    createdOn: '2026-03-09',
  },
]

const ADMIN_OWN_TIMESHEET: Timesheet = {
  id: 'ts-admin',
  weekStart: '2026-03-09',
  status: 'Submitted',
  submittedBy: ADMIN_ID,
  approvedBy: null,
  rejectionReason: null,
  ownerId: ADMIN_ID,
  createdOn: '2026-03-09',
}

describe('ApprovalQueue', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let onApprove: (id: string) => Promise<void>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let onReject: (id: string, reason: string) => Promise<void>

  beforeEach(() => {
    onApprove = vi.fn().mockResolvedValue(undefined) as unknown as (id: string) => Promise<void>
    onReject = vi.fn().mockResolvedValue(undefined) as unknown as (id: string, reason: string) => Promise<void>
  })

  it('renders list of submitted timesheets with week ranges', () => {
    render(
      <ApprovalQueue
        timesheets={SUBMITTED_TIMESHEETS}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    // Should show "Week of:" for each timesheet
    const weekOfLabels = screen.getAllByText(/Week of:/)
    expect(weekOfLabels.length).toBe(2)
  })

  it('clicking Approve calls onApprove with timesheet id', async () => {
    render(
      <ApprovalQueue
        timesheets={SUBMITTED_TIMESHEETS}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    const approveButtons = screen.getAllByRole('button', { name: /approve/i })
    fireEvent.click(approveButtons[0])

    await waitFor(() => {
      expect(onApprove).toHaveBeenCalledWith('ts-1')
    })
  })

  it('clicking Reject reveals text input for reason', () => {
    render(
      <ApprovalQueue
        timesheets={SUBMITTED_TIMESHEETS}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    const rejectButtons = screen.getAllByRole('button', { name: /^reject$/i })
    fireEvent.click(rejectButtons[0])

    expect(screen.getByPlaceholderText(/enter rejection reason/i)).toBeInTheDocument()
  })

  it('submitting rejection with reason calls onReject(id, reason)', async () => {
    render(
      <ApprovalQueue
        timesheets={SUBMITTED_TIMESHEETS}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    // Open reject form for first timesheet
    const rejectButtons = screen.getAllByRole('button', { name: /^reject$/i })
    fireEvent.click(rejectButtons[0])

    // Type a reason
    const textarea = screen.getByPlaceholderText(/enter rejection reason/i)
    fireEvent.change(textarea, { target: { value: 'Missing project codes' } })

    // Confirm rejection
    const confirmButton = screen.getByRole('button', { name: /confirm reject/i })
    fireEvent.click(confirmButton)

    await waitFor(() => {
      expect(onReject).toHaveBeenCalledWith('ts-1', 'Missing project codes')
    })
  })

  it('empty rejection reason disables confirm button', () => {
    render(
      <ApprovalQueue
        timesheets={SUBMITTED_TIMESHEETS}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    // Open reject form
    const rejectButtons = screen.getAllByRole('button', { name: /^reject$/i })
    fireEvent.click(rejectButtons[0])

    // Confirm button should be disabled when reason is empty
    const confirmButton = screen.getByRole('button', { name: /confirm reject/i })
    expect(confirmButton).toBeDisabled()
  })

  it('Cancel hides rejection form', () => {
    render(
      <ApprovalQueue
        timesheets={SUBMITTED_TIMESHEETS}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    // Open reject form
    const rejectButtons = screen.getAllByRole('button', { name: /^reject$/i })
    fireEvent.click(rejectButtons[0])
    expect(screen.getByPlaceholderText(/enter rejection reason/i)).toBeInTheDocument()

    // Cancel
    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    fireEvent.click(cancelButton)

    expect(screen.queryByPlaceholderText(/enter rejection reason/i)).not.toBeInTheDocument()
  })

  it('shows empty state message when no timesheets', () => {
    render(
      <ApprovalQueue
        timesheets={[]}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    expect(screen.getByText(/no timesheets awaiting approval/i)).toBeInTheDocument()
  })

  it('filters out timesheets owned by currentUserId (no self-approval)', () => {
    render(
      <ApprovalQueue
        timesheets={[...SUBMITTED_TIMESHEETS, ADMIN_OWN_TIMESHEET]}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={false}
      />,
    )

    // Should only show 2 rows (not the admin's own timesheet)
    const weekOfLabels = screen.getAllByText(/Week of:/)
    expect(weekOfLabels.length).toBe(2)
  })

  it('shows loading state when loading prop is true', () => {
    render(
      <ApprovalQueue
        timesheets={[]}
        currentUserId={ADMIN_ID}
        onApprove={onApprove}
        onReject={onReject}
        loading={true}
      />,
    )

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })
})

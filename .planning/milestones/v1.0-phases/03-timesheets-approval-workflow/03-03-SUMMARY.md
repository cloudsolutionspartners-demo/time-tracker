---
phase: 03-timesheets-approval-workflow
plan: "03"
subsystem: ui
tags: [react, typescript, approval-workflow, timesheets, routing, navigation]

# Dependency graph
requires:
  - phase: 03-01
    provides: useTimesheets hook with approveTimesheet/rejectTimesheet, Timesheet type, DataverseService.updateTimesheet
  - phase: 03-02
    provides: TimesheetPage, WeeklyGrid, MonthlyGrid for /timesheets route
provides:
  - ApprovalQueue component with approve/reject actions and self-approval prevention
  - ApprovalPage admin-gated page hosting the approval queue
  - /timesheets and /approvals routes registered in App.tsx
  - AppShell nav updated with Timesheets link (all users) and Approvals link (admins only)
affects: [04-dashboard, 05-export]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Direct DataverseService usage in pages for fundamentally different query semantics (admin all-timesheets vs employee own-timesheets)
    - vi.fn() mock casts to typed function signatures for TypeScript verbatimModuleSyntax compatibility

key-files:
  created:
    - src/components/ApprovalQueue.tsx
    - src/components/__tests__/ApprovalQueue.test.tsx
    - src/pages/ApprovalPage.tsx
  modified:
    - src/App.tsx
    - src/components/AppShell.tsx

key-decisions:
  - "ApprovalPage calls DataverseService directly for admin query (status eq 'Submitted' without owner filter) — this is the only exception to the no-direct-DataverseService-in-pages rule, justified by fundamentally different query semantics"
  - "vi.fn() casts use 'as unknown as (...)' pattern for TypeScript strictness with verbatimModuleSyntax — vi.fn<[args], return>() generic syntax not supported in this vitest version"

patterns-established:
  - "ApprovalQueue pattern: filter out own timesheets client-side before rendering — no self-approval"
  - "Admin-gated pages check user.role after useCurrentUser resolves, render access denied message if not admin"

requirements-completed: [TSHT-04, TSHT-05]

# Metrics
duration: 4min
completed: 2026-03-12
---

# Phase 3 Plan 03: Admin Approval Workflow Summary

**Admin approval queue with approve/reject actions, role-gated ApprovalPage, and full timesheet/approval navigation wired into the app shell**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-12T11:38:04Z
- **Completed:** 2026-03-12T11:42:08Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- ApprovalQueue component renders all Submitted timesheets with approve/reject actions; reject requires non-empty reason; self-approval prevented by filtering ownerId === currentUserId
- ApprovalPage is admin-gated via useCurrentUser role check; shows "Access denied" to non-admins; fetches all Submitted timesheets via DataverseService directly
- /timesheets and /approvals routes added to App.tsx; AppShell nav shows Timesheets for all users and Approvals conditionally for admins

## Task Commits

Each task was committed atomically:

1. **Task 1: ApprovalQueue component, ApprovalPage, and tests** - `987a0ee` (feat)
2. **Task 2: Wire routes and navigation** - `681eb38` (feat)

**Plan metadata:** (docs commit - see final_commit step)

_Note: TDD task 1 combined test+implementation in two commits (RED phase confirmed failure before GREEN)_

## Files Created/Modified
- `src/components/ApprovalQueue.tsx` - Approval queue component with approve/reject, self-filter, inline rejection form
- `src/components/__tests__/ApprovalQueue.test.tsx` - 9 RTL tests covering all approval/reject/cancel/empty/self-filter flows
- `src/pages/ApprovalPage.tsx` - Admin-gated page; fetches Submitted timesheets; passes callbacks to ApprovalQueue
- `src/App.tsx` - Added /timesheets (TimesheetPage) and /approvals (ApprovalPage) routes
- `src/components/AppShell.tsx` - Added Timesheets nav link (all users) and Approvals nav link (admin only)

## Decisions Made
- ApprovalPage uses DataverseService directly for the admin fetch (not useTimesheets hook) because the query semantics differ: admin needs all Submitted timesheets without owner filter, while the hook always filters by userId. This is a documented exception.
- vi.fn() mocks cast with `as unknown as (...)` rather than generic type params — vitest in this project doesn't support the `vi.fn<[args], return>()` generic syntax; `as unknown as` cast is the correct workaround.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed TypeScript type errors in vi.fn() mock declarations**
- **Found during:** Task 2 (npm run build verification)
- **Issue:** `vi.fn()` returns `Mock<Procedure | Constructable>` which TypeScript doesn't accept as `(id: string) => Promise<void>`. Build failed with 10 type errors.
- **Fix:** Cast mocks using `as unknown as (id: string) => Promise<void>` pattern
- **Files modified:** `src/components/__tests__/ApprovalQueue.test.tsx`
- **Verification:** `npm run build` passes clean, all 140 tests pass
- **Committed in:** `681eb38` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - bug)
**Impact on plan:** Required for TypeScript strictness with verbatimModuleSyntax. No scope creep.

## Issues Encountered
None beyond the vi.fn() type issue documented above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 3 complete: all timesheets and approval workflow UI is implemented
- Phase 4 (Dashboard) can rely on approved/rejected timesheet status data
- Phase 5 (Export) can rely on the full timesheet data model
- Dataverse security roles (Employee/Admin) must still be configured in the environment before any admin flow works in production

## Self-Check: PASSED

All files confirmed present on disk. All commits confirmed in git log.
- FOUND: src/components/ApprovalQueue.tsx
- FOUND: src/components/__tests__/ApprovalQueue.test.tsx
- FOUND: src/pages/ApprovalPage.tsx
- FOUND: src/App.tsx (modified)
- FOUND: src/components/AppShell.tsx (modified)
- FOUND commit: 987a0ee
- FOUND commit: 681eb38

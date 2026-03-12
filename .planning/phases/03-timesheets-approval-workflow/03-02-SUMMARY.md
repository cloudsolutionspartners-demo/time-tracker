---
phase: 03-timesheets-approval-workflow
plan: 02
subsystem: ui
tags: [react, typescript, timesheets, weekly-grid, monthly-grid, timesheet-page, rtl-tests]

# Dependency graph
requires:
  - phase: 03-timesheets-approval-workflow
    plan: 01
    provides: dateUtils (getWeekStart, toDateString, getWeekDays, getMonthWeeks, bucketByDay, formatWeekRange, formatDate), useTimesheets hook, Timesheet type
  - phase: 02-core-data-entry
    provides: useTimeEntries, useProjects, useCurrentUser hooks, TimeEntry/Project types

provides:
  - WeeklyGrid component: 7-day table with project rows, daily totals, weekly grand total, status badge, rejection reason
  - MonthlyGrid component: weekly summary rows for a month with month grand total and navigation
  - TimesheetPage: weekly/monthly toggle, week/month navigation, submit action for Draft timesheets

affects: [03-03-approval-ui]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - WeeklyGrid derives canEdit from timesheet.status === 'Draft' || timesheet === null
    - TimesheetPage filters entries client-side from useTimeEntries (all user entries fetched once)
    - getOrCreateDraft called via useEffect with cancelled flag on weekly view mount (StrictMode safe)

key-files:
  created:
    - src/components/WeeklyGrid.tsx
    - src/components/MonthlyGrid.tsx
    - src/components/__tests__/WeeklyGrid.test.tsx
    - src/components/__tests__/MonthlyGrid.test.tsx
    - src/pages/TimesheetPage.tsx
    - src/pages/__tests__/TimesheetPage.test.tsx
  modified: []

key-decisions:
  - "Submit button rendered only in TimesheetPage header, not passed as onSubmit to WeeklyGrid, to avoid duplicate button rendering"
  - "TimesheetPage filters entries client-side by date range — useTimeEntries fetches all user entries at once"
  - "WeeklyGrid uses date + 'T00:00:00' when constructing Date from YYYY-MM-DD string to avoid timezone misparse"

patterns-established:
  - "Grid components accept pre-filtered entries — caller (TimesheetPage) is responsible for date-range filtering"
  - "Status badge rendered inside WeeklyGrid alongside rejection reason — status display is grid's responsibility"

requirements-completed: [TSHT-01, TSHT-02, TSHT-03]

# Metrics
duration: 6min
completed: 2026-03-12
---

# Phase 03 Plan 02: Timesheet UI Summary

**WeeklyGrid (7-day table with project rows, totals, status badge) + MonthlyGrid (weekly summaries) + TimesheetPage (view toggle, navigation, submit) — 32 new tests, 131 total passing**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-12T11:28:12Z
- **Completed:** 2026-03-12T11:34:25Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- WeeklyGrid renders a 7-column table (Mon–Sun) with one row per project, daily totals footer, weekly grand total, status badge (Draft/Submitted/Approved/Rejected), and rejection reason display
- MonthlyGrid renders one row per week in a month with week total, month grand total footer, and prev/next navigation
- TimesheetPage wires both grids with weekly/monthly toggle, prev/next navigation, and submit button for Draft timesheets (hidden for Submitted/Approved)
- 32 new RTL tests added (13 WeeklyGrid, 8 MonthlyGrid, 11 TimesheetPage) — all 131 tests pass

## Task Commits

Each task was committed atomically:

1. **Task 1: WeeklyGrid and MonthlyGrid components with tests** - `c04bd9f` (feat)
2. **Task 2: TimesheetPage with view toggle, navigation, and submit** - `f980ec7` (feat)

**Plan metadata:** pending (docs commit)

_Note: TDD tasks committed after RED phase confirmed failing and GREEN phase all passing._

## Files Created/Modified
- `src/components/WeeklyGrid.tsx` - 7-day timesheet grid with project rows, daily/weekly totals, status badge, rejection reason
- `src/components/MonthlyGrid.tsx` - Monthly summary table with weekly rows, month total, navigation
- `src/components/__tests__/WeeklyGrid.test.tsx` - 13 RTL tests covering grid rendering, totals, status badge, rejection reason, empty state
- `src/components/__tests__/MonthlyGrid.test.tsx` - 8 RTL tests covering weekly rows, totals, empty state, navigation
- `src/pages/TimesheetPage.tsx` - Page with weekly/monthly toggle, week/month navigation, submit action
- `src/pages/__tests__/TimesheetPage.test.tsx` - 11 RTL tests covering toggle, navigation, submit button visibility, rejection reason

## Decisions Made
- Submit button placed only in TimesheetPage header — passing `onSubmit` to WeeklyGrid also caused a duplicate button to render (WeeklyGrid renders its own submit when `onSubmit` is provided). Removed duplicate.
- TimesheetPage filters entries client-side from `useTimeEntries` — the hook already fetches all user entries; filtering by date range in the component avoids adding filter params to the hook.
- WeeklyGrid uses `day + 'T00:00:00'` when constructing Date objects from YYYY-MM-DD strings to avoid ambiguous timezone parsing.

## Deviations from Plan

None - plan executed exactly as written. Minor test query adjustments were needed due to multiple elements matching (e.g., "Monthly" button matching `/Mon/` regex), but these are test implementation details, not plan deviations.

## Issues Encountered
- `getByText(/Mon/)` also matched the "Monthly" toggle button — fixed by using more specific regex `/Mon \d/` to target day headers only.
- `getByText('Total')` matched both `<th>` header and `<td>` footer — fixed to use `getAllByText`.
- Submit button appeared twice (header + WeeklyGrid's own submit) when `onSubmit` was passed — removed the `onSubmit` prop from WeeklyGrid call in TimesheetPage.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- WeeklyGrid and MonthlyGrid are ready to be used in Plan 03 (approval UI) — ApprovalPage can reuse WeeklyGrid directly
- TimesheetPage submit action is wired; approval flow (approve/reject buttons) belongs in Plan 03
- All 131 tests pass with no regressions

---
*Phase: 03-timesheets-approval-workflow*
*Completed: 2026-03-12*

## Self-Check: PASSED

All files verified present:
- src/components/WeeklyGrid.tsx
- src/components/MonthlyGrid.tsx
- src/pages/TimesheetPage.tsx
- src/components/__tests__/WeeklyGrid.test.tsx
- src/components/__tests__/MonthlyGrid.test.tsx
- src/pages/__tests__/TimesheetPage.test.tsx
- .planning/phases/03-timesheets-approval-workflow/03-02-SUMMARY.md

All commits verified:
- c04bd9f (Task 1: WeeklyGrid and MonthlyGrid)
- f980ec7 (Task 2: TimesheetPage)

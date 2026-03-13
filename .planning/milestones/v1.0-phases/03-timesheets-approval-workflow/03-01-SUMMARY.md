---
phase: 03-timesheets-approval-workflow
plan: 01
subsystem: api
tags: [react, typescript, dataverse, timesheets, hooks, date-utils]

# Dependency graph
requires:
  - phase: 02-core-data-entry
    provides: DataverseService patterns, useTimeEntries hook pattern, TimeEntry type
  - phase: 01-foundation
    provides: DataverseTypes, dataverse.ts config with TABLES/COLUMNS, fetch-based API layer

provides:
  - dateUtils.ts with getWeekStart, toDateString, getWeekDays, getMonthWeeks, bucketByDay, formatWeekRange, formatDate
  - formatDateShort added to formatters.ts
  - DataverseService.getTimesheets / createTimesheet / updateTimesheet + Timesheet mappers
  - useTimesheets hook with submit/approve/reject/getOrCreateDraft + full test coverage

affects: [03-02-timesheet-ui, 03-03-approval-ui]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - mapTimesheetToDataverse / mapDataverseToTimesheet follows same mapper pattern as Project and TimeEntry
    - getOrCreateDraft: query-first, create-if-empty, re-query pattern for lazy Draft creation
    - toDateString uses getFullYear/getMonth/getDate (never toISOString) to avoid UTC timezone shifts

key-files:
  created:
    - src/utils/dateUtils.ts
    - src/utils/__tests__/dateUtils.test.ts
    - src/hooks/useTimesheets.ts
    - src/hooks/__tests__/useTimesheets.test.ts
  modified:
    - src/services/DataverseService.ts
    - src/utils/formatters.ts

key-decisions:
  - "toDateString uses local date parts (getFullYear/getMonth/getDate) not toISOString() — prevents UTC shift in non-UTC timezones"
  - "getMonthWeeks iterates by 7 from getWeekStart(firstDay) — covers partial weeks at month boundaries"
  - "getOrCreateDraft uses query-first pattern to avoid duplicates; creates Draft only when no match found"
  - "_ownerid_value OData convention used for owner filter in useTimesheets (same as useTimeEntries pattern)"
  - "OData string filter values use single-quotes: eq 'Submitted'"

patterns-established:
  - "Date string pattern: always YYYY-MM-DD via toDateString(), never toISOString()"
  - "bucketByDay strips T-suffix from ISO datetime strings before grouping"
  - "useTimesheets follows useTimeEntries pattern: useState + useEffect with cancelled flag + refreshToken counter"
  - "Nullable Timesheet fields use ?? null in mapTimesheetToDataverse"

requirements-completed: [TSHT-01, TSHT-02, TSHT-03, TSHT-04, TSHT-05]

# Metrics
duration: 4min
completed: 2026-03-12
---

# Phase 03 Plan 01: Timesheets Data Layer Summary

**Date utility functions for ISO week/month bucketing, DataverseService Timesheet CRUD, and useTimesheets hook with submit/approve/reject/getOrCreateDraft — 25 tests all passing**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-12T11:21:18Z
- **Completed:** 2026-03-12T11:25:21Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Date utility module with ISO Monday week start, YYYY-MM-DD formatting (timezone-safe), weekly/monthly bucketing, and display formatters
- DataverseService extended with Timesheet CRUD: getTimesheets (with OData filter), createTimesheet, updateTimesheet + bidirectional mappers
- useTimesheets hook providing full approval workflow: submit, approve, reject, and lazy Draft creation via getOrCreateDraft
- 25 new unit tests (17 dateUtils + 8 useTimesheets) added to the 74 existing, total 99 passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Date utilities with tests** - `856e2b8` (feat)
2. **Task 2: DataverseService Timesheet methods + useTimesheets hook with tests** - `b0a4db1` (feat)

**Plan metadata:** pending (docs commit)

_Note: TDD tasks committed after RED phase confirmed failing and GREEN phase all passing._

## Files Created/Modified
- `src/utils/dateUtils.ts` - getWeekStart, toDateString, getWeekDays, getMonthWeeks, bucketByDay, formatWeekRange, formatDate
- `src/utils/__tests__/dateUtils.test.ts` - 17 unit tests for all date utility functions
- `src/utils/formatters.ts` - Added formatDateShort(dateStr) helper
- `src/services/DataverseService.ts` - Added Timesheet import, mapTimesheetToDataverse, mapDataverseToTimesheet, getTimesheets, createTimesheet, updateTimesheet
- `src/hooks/useTimesheets.ts` - useTimesheets hook with full approval workflow
- `src/hooks/__tests__/useTimesheets.test.ts` - 8 unit tests covering fetch, submit, approve, reject, getOrCreateDraft

## Decisions Made
- `toDateString` uses local date parts (`getFullYear`/`getMonth`/`getDate`) not `toISOString()` — avoids UTC timezone shift in non-UTC environments
- `getMonthWeeks` starts from `getWeekStart(firstDay)` so partial weeks at month boundaries are included
- `getOrCreateDraft` is query-first: reads existing record before creating to avoid duplicates
- `_ownerid_value` OData convention for owner filter (same as `useTimeEntries` pattern established in Phase 2)
- OData string literal filter values use single-quotes per OData spec: `eq 'Draft'`

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All data layer contracts are in place for Plan 02 (TimesheetWeekView UI) and Plan 03 (approval UI)
- `getOrCreateDraft` ready to be called by TimesheetWeekView on mount
- Approval actions (`submit/approve/reject`) ready to be wired to UI buttons
- No blockers — all 99 tests pass

---
*Phase: 03-timesheets-approval-workflow*
*Completed: 2026-03-12*

## Self-Check: PASSED

All files verified present:
- src/utils/dateUtils.ts
- src/utils/__tests__/dateUtils.test.ts
- src/hooks/useTimesheets.ts
- src/hooks/__tests__/useTimesheets.test.ts
- .planning/phases/03-timesheets-approval-workflow/03-01-SUMMARY.md

All commits verified:
- 856e2b8 (Task 1: date utilities)
- b0a4db1 (Task 2: DataverseService + useTimesheets)

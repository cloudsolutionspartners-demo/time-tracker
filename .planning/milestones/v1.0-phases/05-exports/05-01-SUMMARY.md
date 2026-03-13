---
phase: 05-exports
plan: 01
subsystem: ui
tags: [jspdf, jspdf-autotable, pdf, export, react, typescript, vitest, tdd]

# Dependency graph
requires:
  - phase: 03-timesheets-approval-workflow
    provides: TimesheetPage with entries/projects loaded, formatWeekRange utility
  - phase: 02-core-data-entry
    provides: TimeEntry and Project types, useTimeEntries/useProjects hooks
provides:
  - exportTimesheetPdf utility function (src/utils/exportPdf.ts) — pure function, reusable by Plan 02 admin export
  - Export PDF button on TimesheetPage visible in both weekly and monthly views
affects: 05-02 (admin export reuses exportTimesheetPdf utility from this plan)

# Tech tracking
tech-stack:
  added:
    - jspdf 4.x — client-side PDF document creation
    - jspdf-autotable 5.x — table rendering in jsPDF with named ESM imports
    - "@testing-library/user-event" — userEvent.click for interaction tests
  patterns:
    - Pure export utility function with no React/hook dependency (src/utils/exportPdf.ts)
    - autoTable v5 functional API — autoTable(doc, opts) returns table object with finalY
    - Type cast `as unknown as { finalY: number }` for jspdf-autotable bundled d.ts mismatch

key-files:
  created:
    - src/utils/exportPdf.ts
    - src/utils/__tests__/exportPdf.test.ts
  modified:
    - src/pages/TimesheetPage.tsx
    - src/pages/__tests__/TimesheetPage.test.tsx
    - src/components/charts/BillableSplitChart.tsx
    - src/components/charts/HoursPerProjectChart.tsx
    - src/test-setup.ts
    - package.json

key-decisions:
  - "jspdf-autotable v5 d.ts incorrectly declares autoTable returns void — cast to { finalY: number } at call site"
  - "Use mock.instances[0] pattern for constructor mocks in Vitest when vi.fn() is used as a class mock"
  - "Pre-existing TypeScript errors in chart components (recharts Tooltip formatter) fixed inline as blocking Rule 3 deviations"

patterns-established:
  - "Constructor mock pattern: vi.fn(function(this) { this.method = vi.fn() }) then MockClass.mock.instances[0]"
  - "Export utility pattern: pure function takes (opts: ExportOptions), no React/hook deps, calls doc.save() synchronously"

requirements-completed:
  - EXPRT-01

# Metrics
duration: 5min
completed: 2026-03-12
---

# Phase 05 Plan 01: Employee PDF Export Summary

**jspdf + jspdf-autotable installed with pure exportTimesheetPdf utility and Export PDF button on TimesheetPage — 158 tests green**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-12T17:17:04Z
- **Completed:** 2026-03-12T17:22:04Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- Created `src/utils/exportPdf.ts` with `exportTimesheetPdf` function using jspdf + jspdf-autotable v5 named ESM imports
- Added Export PDF button to TimesheetPage header, visible in both weekly and monthly views
- Full test coverage: 5 utility unit tests + 1 page interaction test; full suite 158 tests all green

## Task Commits

Each task was committed atomically:

1. **Task 1: Install jspdf libraries and create exportPdf utility with tests** - `74a82d8` (feat)
2. **Task 2: Add Export PDF button to TimesheetPage** - `42247d5` (feat)

**Plan metadata:** (docs commit — see below)

_Note: Task 1 used TDD (RED then GREEN cycle)_

## Files Created/Modified

- `src/utils/exportPdf.ts` - Pure PDF generation utility: ExportOptions interface, exportTimesheetPdf function using jspdf + autoTable v5 API
- `src/utils/__tests__/exportPdf.test.ts` - 5 unit tests covering save filename, row formatting, finalY positioning, empty entries, unknown projectId fallback
- `src/pages/TimesheetPage.tsx` - Added handleExport function and Export PDF button (btn-secondary) in timesheet-page-header
- `src/pages/__tests__/TimesheetPage.test.tsx` - Added exportPdf mock and Export PDF click test; upgraded to @testing-library/user-event
- `src/components/charts/BillableSplitChart.tsx` - Fixed recharts Tooltip formatter type (pre-existing TS error)
- `src/components/charts/HoursPerProjectChart.tsx` - Fixed recharts Tooltip formatter type (pre-existing TS error)
- `src/test-setup.ts` - Fixed global -> globalThis cast for ResizeObserver stub (pre-existing TS error)
- `package.json` - Added jspdf, jspdf-autotable, @testing-library/user-event

## Decisions Made

- `jspdf-autotable v5` bundled type declaration incorrectly declares `autoTable` as returning `void`, but at runtime it returns the table object with `finalY`. Used `as unknown as { finalY: number }` cast at the call site to align with actual runtime behavior.
- Vitest constructor mock: `vi.fn(function(this) { this.method = vi.fn() })` with `MockClass.mock.instances[0]` to access the constructed instance's methods — arrow function factory cannot be used as a constructor.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed jspdf-autotable type declaration mismatch**
- **Found during:** Task 1 (create exportPdf utility)
- **Issue:** jspdf-autotable v5 bundled d.ts declares `autoTable` returns `void` but runtime returns `{ finalY: number }` — TypeScript error on `table.finalY`
- **Fix:** Cast autoTable return to `as unknown as { finalY: number }` with explanatory comment
- **Files modified:** src/utils/exportPdf.ts
- **Verification:** All 5 unit tests pass, npm run build succeeds
- **Committed in:** 74a82d8 (Task 1 commit)

**2. [Rule 3 - Blocking] Fixed pre-existing TypeScript errors blocking npm run build**
- **Found during:** Task 1 verification (npm run build)
- **Issue:** Three pre-existing TS errors in BillableSplitChart.tsx, HoursPerProjectChart.tsx (recharts Tooltip formatter type), and test-setup.ts (global not defined) blocked build
- **Fix:** Changed Tooltip formatters to type-guard `(v) => typeof v === 'number' ? v.toFixed(1)+'h' : v`; changed `global` to `(globalThis as ...).ResizeObserver`
- **Files modified:** src/components/charts/BillableSplitChart.tsx, src/components/charts/HoursPerProjectChart.tsx, src/test-setup.ts
- **Verification:** npm run build passes cleanly
- **Committed in:** 74a82d8 (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 type bug, 1 blocking build error)
**Impact on plan:** Both fixes necessary for correctness and build success. No scope creep.

## Issues Encountered

- Vitest constructor mock with arrow function (`vi.fn(() => ({...}))`) throws "is not a constructor" — switched to `vi.fn(function(this) { this.method = vi.fn() })` with `mock.instances[0]` access pattern.

## Next Phase Readiness

- `exportTimesheetPdf` utility is ready for reuse in Plan 02 (admin export page)
- Build passes, all tests green
- No blockers for Plan 02

---
*Phase: 05-exports*
*Completed: 2026-03-12*

## Self-Check: PASSED

- `src/utils/exportPdf.ts` — FOUND
- `src/utils/__tests__/exportPdf.test.ts` — FOUND
- `.planning/phases/05-exports/05-01-SUMMARY.md` — FOUND
- Commit 74a82d8 — FOUND
- Commit 42247d5 — FOUND

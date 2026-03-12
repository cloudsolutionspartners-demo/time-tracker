---
phase: 02-core-data-entry
plan: 02
subsystem: api
tags: [react, typescript, hooks, dataverse, odata, timer, tdd]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: DataverseService.ts, COLUMNS config, TimeEntry types, CurrentUser type
  - phase: 02-core-data-entry
    plan: 01
    provides: useProjects pattern, project CRUD foundation
provides:
  - useTimer hook - persistent start/stop timer backed by Dataverse
  - useTimeEntries hook - CRUD hook with owner filtering and timer exclusion
affects: [03-time-entry-ui, 04-timesheets, 05-admin-reports]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - TDD (RED/GREEN) for all hooks
    - activeEntryRef pattern for stale closure prevention in useCallback
    - cancelled flag + refreshToken for StrictMode-safe re-fetch
    - COLUMNS config references in OData filter strings (no hardcoded column names)

key-files:
  created:
    - src/hooks/useTimer.ts
    - src/hooks/useTimeEntries.ts
    - src/hooks/__tests__/useTimer.test.ts
    - src/hooks/__tests__/useTimeEntries.test.ts
  modified: []

key-decisions:
  - "useTimer uses activeEntryRef (useRef) to avoid stale closure in stop() callback — stop() reads the latest activeEntry without being in its deps array"
  - "start() checks activeEntryRef first for auto-stop, then falls back to Dataverse re-fetch for orphaned timers — handles both in-session and cross-session scenarios"
  - "elapsedSeconds interval test uses real timers (1.1s sleep) not vi.useFakeTimers — fake timers + waitFor interaction caused 5s timeouts in jsdom environment"
  - "DataverseService mapTimeEntryToDataverse null check (timerStart !== undefined) correctly passes null through — no mapper fix needed"
  - "useTimeEntries uses _ownerid_value (system OData convention) for lookup filter, not COLUMNS.timeEntry.ownerId (custom column)"

patterns-established:
  - "activeEntryRef: Mirror state in useRef for stale-closure-free access in useCallback"
  - "fetchOpenTimer: Internal helper function that builds and executes OData filter for open timer query"
  - "refreshToken: Increment counter pattern to trigger useEffect re-run after mutations"

requirements-completed: [TIME-01, TIME-02, TIME-03, TIME-04, TIME-05]

# Metrics
duration: 15min
completed: 2026-03-12
---

# Phase 2 Plan 02: useTimer and useTimeEntries Hooks Summary

**Persistent Dataverse-backed timer hook (start/stop/resume) and owner-filtered time entry CRUD hook, both fully tested with TDD.**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-03-12T02:49:00Z
- **Completed:** 2026-03-12T02:56:00Z
- **Tasks:** 2 (4 commits — 2 RED, 2 GREEN)
- **Files modified:** 4 created

## Accomplishments

- useTimer: persistent timer that survives browser close by storing timerStart in Dataverse; resumes on mount by querying open entries
- useTimer: auto-stops any existing open timer before starting a new one (prevents orphaned timer entries)
- useTimeEntries: fetches only completed entries for the current user (owner-filtered, timerStart eq null)
- useTimeEntries: CRUD operations with automatic refresh trigger after each mutation
- 69 tests passing across all 7 test files — zero regressions

## Task Commits

Each task was committed atomically:

1. **Task 1 RED: useTimer tests** - `3a37e32` (test)
2. **Task 1 GREEN: useTimer implementation** - `ac4d9fe` (feat)
3. **Task 2 RED: useTimeEntries tests** - `5c32b26` (test)
4. **Task 2 GREEN: useTimeEntries implementation** - `f685d0d` (feat)

_Note: TDD tasks committed as separate RED/GREEN commits per protocol_

## Files Created/Modified

- `src/hooks/useTimer.ts` - Persistent Dataverse-backed timer: start/stop/resume, auto-stop orphans, minimum hours floor 0.02
- `src/hooks/useTimeEntries.ts` - Owner-filtered time entry CRUD with refreshToken re-fetch pattern
- `src/hooks/__tests__/useTimer.test.ts` - 13 tests covering all timer lifecycle scenarios
- `src/hooks/__tests__/useTimeEntries.test.ts` - 14 tests covering fetch, CRUD, filter correctness

## Decisions Made

- **activeEntryRef pattern**: `stop()` is a `useCallback` that reads `activeEntry` via `useRef` to avoid stale closure — avoids re-creating the callback on every state change while keeping access to latest value
- **start() dual check**: Checks `activeEntryRef.current` first (fast, in-session), falls back to Dataverse re-fetch for orphaned timers (cross-session). This prevents both in-session and startup duplicate timers
- **Interval test with real timers**: `vi.useFakeTimers()` inside test body with `waitFor` caused consistent 5s timeouts in jsdom. Restructured to test elapsed calculation from a pre-set timerStart (5s ago) with 1.1s real sleep for interval verification
- **No DataverseService mapper fix needed**: The existing `timerStart !== undefined` check correctly passes `null` through (null !== undefined is true), so null is included in the PATCH body

## Deviations from Plan

None - plan executed exactly as written. DataverseService mapper verified correct (no fix needed as noted in RESEARCH pitfall 2 analysis).

## Issues Encountered

- `vi.useFakeTimers()` in test body with `waitFor` caused 5-second timeouts in the jsdom environment — resolved by restructuring the interval test to use real timers with a pre-set elapsed timerStart value (Rule 1 auto-fix applied to test implementation approach)

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Both hooks are ready for UI integration in Plan 03 (TimeEntryForm, TimerButton components)
- useTimer exports: `{ isRunning, elapsedSeconds, activeEntry, start, stop, error }`
- useTimeEntries exports: `{ entries, loading, error, createEntry, updateEntry, deleteEntry, refresh }`
- No blockers

---
*Phase: 02-core-data-entry*
*Completed: 2026-03-12*

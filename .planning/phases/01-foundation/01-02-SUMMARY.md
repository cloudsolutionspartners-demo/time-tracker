---
phase: 01-foundation
plan: 02
subsystem: ui
tags: [react-router, hashrouter, hooks, dataverse, role-detection, vitest, testing-library]

# Dependency graph
requires:
  - phase: 01-01
    provides: DataverseService.whoAmI() and getCurrentUserWithRoles(), ROLE_NAMES config, CurrentUser type
provides:
  - HashRouter with two routes (/ and /projects) via createHashRouter
  - useCurrentUser hook — fetches WhoAmI + roles, returns { user, loading, error }
  - AppShell layout component with header, nav links, and RoleBadge
  - RoleBadge component displaying user name and role
  - HomePage (smoke test page)
  - ProjectsPage (placeholder for Phase 2)
  - 9 unit tests for useCurrentUser hook
affects:
  - 01-03
  - 01-04
  - all subsequent plans using useCurrentUser or AppShell

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "useCurrentUser hook is the single source of user identity — components call the hook, never DataverseService directly"
    - "AppShell wraps all routes and owns the user fetch — one fetch per session"
    - "AbortController + cancelled flag prevents double-fetch side effects from React StrictMode"

key-files:
  created:
    - src/hooks/useCurrentUser.ts
    - src/hooks/__tests__/useCurrentUser.test.ts
    - src/components/AppShell.tsx
    - src/components/RoleBadge.tsx
    - src/pages/HomePage.tsx
    - src/pages/ProjectsPage.tsx
  modified:
    - src/App.tsx
    - src/App.css

key-decisions:
  - "useCurrentUser hook handles AbortController cleanup to prevent state updates after unmount in React StrictMode"
  - "AppShell owns the user fetch at layout level — all child routes share one CurrentUser without prop-drilling"
  - "RoleBadge distinguishes admin vs employee visually with color-coded badge (blue for admin, green for employee)"

patterns-established:
  - "Pattern 4: useCurrentUser() is the canonical way to access current user — never call DataverseService.whoAmI() from components"
  - "Pattern 5: AbortController + cancelled boolean = safe async cleanup in hooks (works in both React 18/19 StrictMode)"

requirements-completed: [FNDN-03, FNDN-04]

# Metrics
duration: 2min
completed: 2026-03-12
---

# Phase 1 Plan 2: App Shell, Routing, and Role Detection Summary

**HashRouter with two routes, useCurrentUser hook that detects admin vs employee role via Dataverse WhoAmI + systemuserroles, and AppShell layout with RoleBadge — 19 tests passing**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-03-11T23:37:23Z
- **Completed:** 2026-03-11T23:39:25Z
- **Tasks:** 3 (2 auto + 1 checkpoint:human-verify — approved)
- **Files modified:** 8

## Accomplishments

- Created `useCurrentUser` hook: fetches WhoAmI then getCurrentUserWithRoles, detects admin role by name, returns typed CurrentUser with loading/error states
- Created `AppShell` layout with header navigation and RoleBadge — shows loading/error/user states cleanly
- Rewired `App.tsx` to use `createHashRouter` with `/` and `/projects` routes — no BrowserRouter that would break on reload
- Build output confirmed: dist/index.html uses `./assets/` relative paths (Power Apps deployment ready)
- 19/19 tests pass across DataverseService (10) and useCurrentUser (9)

## Task Commits

Each task was committed atomically:

1. **Task 1 RED: failing tests for useCurrentUser** - `112df8e` (test)
2. **Task 1 GREEN: useCurrentUser implementation** - `e91ecdb` (feat)
3. **Task 2: App shell, routing, pages, role display** - `0172d4a` (feat)
4. **Task 3: Verify app shell and routing in browser** - checkpoint approved by user

**Plan metadata:** `c1756e3` (docs: complete plan)

_Note: TDD tasks may have multiple commits (test -> feat -> refactor)_

## Files Created/Modified

- `src/hooks/useCurrentUser.ts` - Hook: WhoAmI + roles fetch, role detection, loading/error states, AbortController cleanup
- `src/hooks/__tests__/useCurrentUser.test.ts` - 9 unit tests covering all hook behaviors with mocked DataverseService
- `src/components/AppShell.tsx` - Layout: header with nav links, RoleBadge, Outlet for child routes
- `src/components/RoleBadge.tsx` - Badge showing user name and role (color-coded: blue=admin, green=employee)
- `src/pages/HomePage.tsx` - Home route: "Connected to Dataverse" smoke test page
- `src/pages/ProjectsPage.tsx` - Projects route: placeholder for Phase 2
- `src/App.tsx` - Rewritten: createHashRouter with AppShell as layout and two child routes
- `src/App.css` - Rewritten: minimal AppShell header and content layout styles

## Decisions Made

- Used `AbortController` + `cancelled` boolean flag for cleanup — both are needed because AbortController only cancels fetch, not the subsequent `if (!cancelled) setState(...)` calls after await.
- AppShell holds the `useCurrentUser()` call at the layout level so all child routes share one user fetch per session without prop-drilling.
- RoleBadge uses inline styles rather than CSS classes to keep it self-contained and avoid naming conflicts.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The `act(...)` warnings in tests are expected React StrictMode behavior when checking initial loading state — they are warnings only, not failures, and all 9 tests pass.

## User Setup Required

None — no external service configuration required at this stage.

## Next Phase Readiness

- HashRouter routing works — /#/ and /#/projects routes are functional
- useCurrentUser hook is ready for any component that needs the current user's identity or role
- AppShell provides the persistent header for all future pages
- Task 3 (checkpoint:human-verify) was approved by the user — Phase 1 is complete
- Phase 2 (Projects CRUD) can begin

---
*Phase: 01-foundation*
*Completed: 2026-03-12*

---
phase: 01-foundation
plan: 01
subsystem: infra
tags: [vite, typescript, vitest, dataverse, react, fetch]

# Dependency graph
requires: []
provides:
  - Vite config with base: './' for Power Apps deployment
  - Dataverse config with PUBLISHER_PREFIX, TABLES, COLUMNS, ROLE_NAMES constants
  - TypeScript interfaces for Project, TimeEntry, Timesheet, WhoAmIResponse, SystemUserWithRoles, CurrentUser
  - DataverseService with typed CRUD (get/post/patch/delete) and table-specific methods
  - Vitest test infrastructure with jsdom environment
affects:
  - 01-02
  - 01-03
  - 01-04
  - all subsequent plans using DataverseService

# Tech tracking
tech-stack:
  added: [vitest, @testing-library/react, @testing-library/jest-dom, jsdom, react-router-dom]
  patterns:
    - "All Dataverse calls go through DataverseService.ts (fetch wrapper)"
    - "Table and column names flow from src/config/dataverse.ts — change prefix once, propagates everywhere"
    - "Column mapping helpers (mapProjectToDataverse / mapDataverseToProject) separate API surface from internal types"
    - "OData headers set centrally in getODataHeaders() helper"
    - "import type for all TypeScript type-only imports (verbatimModuleSyntax compliance)"

key-files:
  created:
    - src/config/dataverse.ts
    - src/types/DataverseTypes.ts
    - src/services/DataverseService.ts
    - src/services/__tests__/DataverseService.test.ts
    - vitest.config.ts
  modified:
    - vite.config.ts
    - package.json
    - package-lock.json

key-decisions:
  - "PUBLISHER_PREFIX set to 'cr' — must verify actual prefix in maker portal before Dataverse table creation"
  - "vitest.config.ts is separate from vite.config.ts to allow different environments without coupling"
  - "DataverseService uses 'import type' for all DataverseTypes imports (verbatimModuleSyntax requires this)"

patterns-established:
  - "Pattern 1: All Dataverse fetch calls go through DataverseService.ts request() helper — never call fetch directly from components"
  - "Pattern 2: Column names always read from COLUMNS config — never hardcode prefixed names (e.g., cr_tt_name) inline"
  - "Pattern 3: Use 'import type' for interfaces and types when verbatimModuleSyntax is enabled"

requirements-completed: [FNDN-01, FNDN-02]

# Metrics
duration: 4min
completed: 2026-03-12
---

# Phase 1 Plan 1: Foundation — Project Config, Types, and DataverseService

**Vite config with relative asset paths, typed DataverseService with fetch-based CRUD for Projects/TimeEntries/WhoAmI, and Vitest test infrastructure — all wired through a single prefix-driven config file**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-03-11T23:31:15Z
- **Completed:** 2026-03-11T23:34:32Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- Updated vite.config.ts with `base: './'` so dist/index.html uses `./assets/` relative paths — required for Power Apps Code App deployment
- Created `src/config/dataverse.ts` with PUBLISHER_PREFIX, TABLES, COLUMNS, ROLE_NAMES — single source of truth for all Dataverse schema names
- Created `src/types/DataverseTypes.ts` with all entity interfaces (Project, TimeEntry, Timesheet, WhoAmIResponse, SystemUserWithRoles, CurrentUser, UserRole)
- Implemented `DataverseService` with generic request helpers (get/post/patch/delete) and typed table-specific methods for Projects, TimeEntries, and auth
- Set up Vitest with jsdom — 10 tests passing covering URL construction, OData headers, error handling, 204 handling, and column mapping

## Task Commits

Each task was committed atomically:

1. **Task 1: Config, deps, types, Dataverse config** - `21f8ccd` (chore)
2. **Task 2 RED: Failing DataverseService tests** - `9f01b15` (test)
3. **Task 2 GREEN: DataverseService implementation** - `41c61f9` (feat)
4. **Task 2 Auto-fix: import type fix** - `5083444` (fix)

**Plan metadata:** (committed with this summary)

_Note: TDD tasks may have multiple commits (test → feat → refactor)_

## Files Created/Modified

- `vite.config.ts` - Added base: './' and server host/port for Power Apps deployment
- `package.json` - Added test script, installed react-router-dom, vitest, testing-library
- `vitest.config.ts` - Vitest config with jsdom environment and globals
- `src/config/dataverse.ts` - PUBLISHER_PREFIX, TABLES, COLUMNS, ROLE_NAMES constants
- `src/types/DataverseTypes.ts` - All Dataverse entity interfaces and utility types
- `src/services/DataverseService.ts` - Typed fetch wrapper with CRUD and table methods
- `src/services/__tests__/DataverseService.test.ts` - 10 unit tests for DataverseService

## Decisions Made

- PUBLISHER_PREFIX is set to `'cr'` as a placeholder — must be verified in the Dataverse maker portal before any schema is created. Comment in config file reminds of this.
- vitest.config.ts is kept separate from vite.config.ts so test environment (jsdom) does not bleed into the production build.
- Used `import type` for all DataverseTypes imports in DataverseService — required by TypeScript `verbatimModuleSyntax` mode which is enabled in this project's tsconfig.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed type-only imports to comply with verbatimModuleSyntax**
- **Found during:** Task 2 (DataverseService implementation) — discovered during `npm run build` verification
- **Issue:** `tsc -b` failed with TS1484 errors because DataverseService.ts imported type-only values without `import type`, violating the project's `verbatimModuleSyntax` TypeScript setting
- **Fix:** Changed import statement to `import type { ... }` and removed unused `Timesheet` import
- **Files modified:** `src/services/DataverseService.ts`
- **Verification:** `npm run build` passes, all 10 vitest tests still pass after fix
- **Committed in:** `5083444`

---

**Total deviations:** 1 auto-fixed (1 Rule 1 bug fix)
**Impact on plan:** Necessary for build compliance. No scope creep.

## Issues Encountered

None beyond the auto-fixed TypeScript import issue above.

## User Setup Required

None — no external service configuration required at this stage. The PUBLISHER_PREFIX in `src/config/dataverse.ts` must be updated to match the actual Dataverse environment prefix before Phase 2 schema creation.

## Next Phase Readiness

- Vite build produces relative asset paths — ready for Power Apps deployment
- DataverseService ready for use in all subsequent plans
- Type system complete — all plans can import entity interfaces
- Test infrastructure in place — future components can be tested with Vitest
- react-router-dom installed — ready for Plan 02 routing setup
- PUBLISHER_PREFIX must be confirmed in maker portal before Dataverse tables are created in later plans

---
*Phase: 01-foundation*
*Completed: 2026-03-12*

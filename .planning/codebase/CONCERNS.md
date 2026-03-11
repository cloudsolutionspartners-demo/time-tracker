# Codebase Concerns

**Analysis Date:** 2026-03-12

## Project Scaffolding vs Requirements Mismatch

**Issue:** Project specification defines a Time Tracker with timer, timesheets, dashboard, and exports for Power Apps, but codebase contains only default Vite template with no actual feature implementation.

**Files:** `src/App.tsx`, `src/main.tsx`

**Impact:** All specified features (time tracking, timesheets, dashboard, exports, Dataverse integration) are missing. Project cannot fulfill requirements without complete feature build-out.

**Fix approach:** Implement full feature set from specification:
- Create time entry tracking system with `src/pages/TimeEntry.tsx`
- Build timer component with `src/components/Timer.tsx`
- Create timesheet view with `src/pages/Timesheet.tsx`
- Build dashboard with `src/pages/Dashboard.tsx`
- Implement export functionality with `src/services/ExportService.ts`
- Create Dataverse service integration at `src/services/DataverseService.ts`

## Missing Service Layer for Dataverse Integration

**Issue:** CLAUDE.md mandates "All Dataverse calls go through src/services/DataverseService.ts" but this file does not exist. No Web API integration is implemented.

**Files:** Missing `src/services/DataverseService.ts`

**Impact:** Power Apps Code App cannot communicate with Dataverse. Time tracking data cannot be persisted. Project is non-functional for Power Apps deployment.

**Fix approach:** Create `src/services/DataverseService.ts` with:
- Fetch-based Web API client for Dataverse authentication
- Methods for CRUD operations on time entries, projects, employees
- Error handling and retry logic for network failures
- Token refresh mechanism for Power Apps context

## Test Framework Missing

**Issue:** `npm test` command is defined in package.json but no test framework (Jest, Vitest) is installed or configured.

**Files:** `package.json` (lines 6-10), missing test config files

**Impact:** Cannot run tests. Test suite will immediately fail. No way to validate features or prevent regressions.

**Fix approach:**
- Install Jest or Vitest: `npm install --save-dev jest @testing-library/react @testing-library/jest-dom`
- Create `jest.config.js` with TypeScript support
- Create test files in `src/__tests__/` directory for all components and services

## ESLint Configuration Incomplete

**Issue:** ESLint config at `eslint.config.js` uses only recommended rules. README.md specifically warns this is insufficient for production and recommends type-aware linting with `tseslint.configs.recommendedTypeChecked` or stricter variants.

**Files:** `eslint.config.js` (lines 12-16), `README.md` (lines 26-30)

**Impact:** Type errors and stylistic issues will not be caught during development. Code quality enforcement is minimal.

**Fix approach:** Update `eslint.config.js` to:
- Replace `tseslint.configs.recommended` with `tseslint.configs.recommendedTypeChecked`
- Add `parserOptions.project` pointing to `tsconfig.app.json`
- Add ESLint plugins for React specific rules per README recommendations

## No State Management System

**Issue:** CLAUDE.md specifies "State management via custom hooks in hooks/" but no hooks directory or custom hooks exist.

**Files:** Missing `src/hooks/` directory entirely

**Impact:** When features are built, there is no established pattern for managing app-wide state (current user, selected project, timer state, etc.). Code will likely develop inconsistent state management patterns.

**Fix approach:** Create `src/hooks/` directory with:
- `useAuth.ts` for authentication state
- `useTimeEntries.ts` for time entry management
- `useTimer.ts` for timer state
- Use React Context or custom reducer pattern consistently

## No Type Definitions

**Issue:** CLAUDE.md specifies "Types in types/Contact.ts" (legacy PCF reference) but no types directory exists. No TypeScript types for Time, TimeEntry, Project, Employee, or other domain models.

**Files:** Missing `src/types/` directory entirely

**Impact:** Weak type safety. Features will be built with loose typing, increasing runtime errors.

**Fix approach:** Create `src/types/` directory with:
- `src/types/TimeEntry.ts` - time entry domain model
- `src/types/Project.ts` - project domain model
- `src/types/Employee.ts` - employee domain model
- `src/types/Timer.ts` - timer state type

## No Utility Functions

**Issue:** CLAUDE.md specifies "Utility functions in utils/formatters.ts" but no utils directory exists.

**Files:** Missing `src/utils/` directory entirely

**Impact:** Formatting logic for dates, times, durations will be scattered. Time formatting is critical for time tracking and will be duplicated across components.

**Fix approach:** Create `src/utils/formatters.ts` with:
- `formatDuration(ms: number): string` - format milliseconds as HH:MM:SS
- `formatDate(date: Date): string` - format for display
- `formatTime(date: Date): string` - format for display
- `parseTime(input: string): number` - parse time inputs

## No Component Structure

**Issue:** CLAUDE.md specifies component organization at `components/` but directory doesn't exist. No components for ContactCard, ContactList, ContactForm, SearchBar (legacy references) or Time Tracker components.

**Files:** Missing `src/components/` directory entirely

**Impact:** No established component patterns. Future components will lack consistency.

**Fix approach:** Create `src/components/` directory with structure:
- `src/components/Timer.tsx` - stopwatch/timer component
- `src/components/TimeEntry.tsx` - single time entry display
- `src/components/TimesheetTable.tsx` - timesheet data display
- `src/components/ProjectSelect.tsx` - project picker

## Vite Beta Version Risk

**Issue:** `package.json` specifies `"vite": "^8.0.0-beta.13"` - a beta version. Build tool is not stable.

**Files:** `package.json` (line 28)

**Impact:** Unexpected breaking changes between vite beta versions. Build may fail unpredictably. Not suitable for production deployment.

**Fix approach:** Update to stable Vite release:
- Change version to `"^5.0.0"` or latest stable major
- Run `npm update vite @vitejs/plugin-react`
- Test build and development server

## No Environment Configuration

**Issue:** CLAUDE.md states "Use Dataverse Web API via fetch()" and implies environment-specific configuration (dev vs production), but no `.env` file, environment config system, or Dataverse API endpoint configuration exists.

**Files:** Missing `src/config/` or `.env.example`

**Impact:** Dataverse API endpoint cannot be configured. Cannot deploy to different Dataverse environments.

**Fix approach:**
- Create `.env.example` documenting required env vars
- Create `src/config/environment.ts` to load and validate env vars
- Document Power Apps context integration

## No Error Boundaries

**Issue:** No error boundary components exist for React error handling.

**Files:** Missing `src/components/ErrorBoundary.tsx`

**Impact:** Unhandled component errors will crash the entire app. Users get white screen instead of helpful error message.

**Fix approach:** Create `src/components/ErrorBoundary.tsx` implementing React ErrorBoundary API with fallback UI.

## Unused Assets

**Issue:** `src/assets/react.svg` and default images imported in `App.tsx` are boilerplate artifacts.

**Files:** `src/App.tsx` (lines 2-3), `src/assets/`

**Impact:** Dead code pollutes imports. Confuses developers about actual app structure.

**Fix approach:** Remove default Vite template:
- Delete `src/assets/` directory
- Remove logo imports from `src/App.tsx`
- Replace with actual Time Tracker UI

## TypeScript Strict Mode Configuration Gaps

**Issue:** `tsconfig.app.json` enables `strict: true` and several strict checks, but missing some important strictness options.

**Files:** `tsconfig.app.json` (line 20)

**Impact:** Potential null pointer errors and type coercion issues could slip through.

**Fix approach:** Add these options to `tsconfig.app.json`:
- `"noImplicitAny": true` - flag missing type annotations
- `"noImplicitThis": true` - flag implicit this
- `"alwaysStrict": true` - emit "use strict"

## No API Route Testing

**Issue:** When Dataverse service is created, there will be no way to test it in isolation. No mock server or API stubbing capability exists.

**Files:** No test utilities or mocking setup

**Impact:** Integration tests cannot run without connecting to real Dataverse. Slow feedback loop. Tests cannot run in CI without live Dataverse credentials.

**Fix approach:** When creating test infrastructure:
- Install `msw` (Mock Service Worker) for API mocking
- Create `src/__mocks__/handlers.ts` for Dataverse API stubs
- Document how to mock Dataverse responses in tests

## Unused Strict TypeScript Linting

**Issue:** ESLint configured with minimal rules, but TypeScript compiler configured with very strict settings (`noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`). Mismatch between build tool strictness and lint enforcement.

**Files:** `tsconfig.app.json` (lines 21-25), `eslint.config.js`

**Impact:** Build will fail from unused code but ESLint won't warn. Creates frustration during development.

**Fix approach:** Enable corresponding ESLint rules:
- `@typescript-eslint/no-unused-vars`
- `no-fallthrough`
- Configure ESLint to fail on these issues before TypeScript compiler runs

## No README for Architecture

**Issue:** Root `README.md` is generic Vite template documentation. Does not describe Time Tracker features, architecture, or how to develop.

**Files:** `README.md` (entire content)

**Impact:** New developers cannot understand project structure. Onboarding is difficult. No development guidelines.

**Fix approach:** Replace README.md with:
- Time Tracker feature overview
- Architecture diagram
- Development setup instructions
- Dataverse integration guide
- Deployment to Power Apps steps

---

*Concerns audit: 2026-03-12*

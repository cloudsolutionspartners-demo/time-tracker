---
phase: 02-core-data-entry
plan: 01
subsystem: project-management
tags: [hooks, components, forms, crud, tdd, utilities]
dependency_graph:
  requires: [01-foundation]
  provides: [useProjects, ProjectForm, ProjectsPage, formatters]
  affects: [02-02-time-entry, 02-03-timesheet]
tech_stack:
  added: []
  patterns: [cancelled-flag-cleanup, refreshToken-refetch, controlled-form, inline-form-reveal]
key_files:
  created:
    - src/utils/formatters.ts
    - src/utils/formatters.test.ts
    - src/hooks/useProjects.ts
    - src/hooks/__tests__/useProjects.test.ts
    - src/components/ProjectForm.tsx
    - src/components/__tests__/ProjectForm.test.tsx
    - src/test-setup.ts
  modified:
    - src/pages/ProjectsPage.tsx
    - src/App.css
    - vitest.config.ts
decisions:
  - "ProjectsPage uses inline form reveal (show above list) not a modal — simpler, avoids dialog accessibility complexity at this scope"
  - "isBillable defaults to true in create mode — projects are billable by default"
  - "setupFiles added to vitest.config.ts for @testing-library/jest-dom — required for toBeInTheDocument, toBeDisabled matchers"
metrics:
  duration: "6 min"
  completed_date: "2026-03-12"
  tasks_completed: 3
  files_created: 7
  files_modified: 3
  tests_added: 23
---

# Phase 2 Plan 1: Project Management Summary

**One-liner:** Full project CRUD (create/edit/archive) with useProjects hook, ProjectForm component, ProjectsPage, and shared time formatters using TDD throughout.

## Tasks Completed

| Task | Description | Commit | Status |
|------|-------------|--------|--------|
| 1 | Utility formatters (formatElapsed, formatHours) with TDD | a3bfe86 | Done |
| 2 | useProjects hook with CRUD and refresh pattern | 8a85a0a | Done |
| 3 | ProjectForm component, ProjectsPage, test infrastructure | cdab8b3 | Done |

## What Was Built

### src/utils/formatters.ts
- `formatElapsed(totalSeconds)` — formats as `HH:MM:SS` with zero-padding using `padStart`
- `formatHours(hours)` — formats as `X.XXh` using `toFixed(2)`

### src/hooks/useProjects.ts
- Fetches projects from `DataverseService.getProjects()` on mount
- `activeProjects` derived by filtering `isArchived === false`
- `createProject`, `updateProject`, `archiveProject` — all await Dataverse then increment `refreshToken`
- `cancelled` flag pattern (from `useCurrentUser`) for StrictMode-safe cleanup
- `useCallback` on all mutation functions

### src/components/ProjectForm.tsx
- Controlled form with `name`, `description`, `isBillable` fields
- Create mode: empty fields, `isBillable` defaults to `true`, button says "Create Project"
- Edit mode: pre-filled from `initialValues`, button says "Save Changes"
- Inline validation: name required, shows `field-error` span
- Submitting state: disables all fields and buttons, shows "Saving..."
- Submit error: shows inline error div, re-enables form for retry

### src/pages/ProjectsPage.tsx
- Replaces Phase 1 stub with full working page
- Uses `useProjects()` hook exclusively (no direct DataverseService imports)
- Shows loading/error states
- Active projects table: Name, Description, Billable, Actions (Edit/Archive)
- "New Project" button opens form inline above the table
- Edit button opens form with `initialValues` from the row
- Archive button calls `window.confirm` guard then `archiveProject(id)`
- After any mutation, form closes and list auto-refreshes via hook

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added @testing-library/jest-dom setup to vitest config**
- **Found during:** Task 3 (ProjectForm tests)
- **Issue:** `toBeInTheDocument` and `toBeDisabled` matchers from jest-dom were not configured in the vitest test environment. Tests failed with "Invalid Chai property" errors.
- **Fix:** Created `src/test-setup.ts` importing `@testing-library/jest-dom`, added `setupFiles: ['./src/test-setup.ts']` to `vitest.config.ts`
- **Files modified:** `vitest.config.ts`, `src/test-setup.ts` (new)
- **Commit:** cdab8b3

**2. [Rule 1 - Bug] Fixed test using `getByRole('form')` without accessible name**
- **Found during:** Task 3 (ProjectForm tests)
- **Issue:** The test used `screen.getByRole('form')` to submit the form, but `<form>` elements only have the `form` ARIA role when they have an accessible name (`aria-label`/`aria-labelledby`). The form had no name.
- **Fix:** Changed to `fireEvent.click(screen.getByRole('button', { name: /create project/i }))` which triggers form submission via button click.
- **Files modified:** `src/components/__tests__/ProjectForm.test.tsx`
- **Commit:** cdab8b3

## Verification Results

- `npm test` — 55 tests pass across 7 test files (formatters: 6, DataverseService: 10, useCurrentUser: 9, useProjects: 12, useTimer: 13, ProjectForm: 5)
- `npm run build` — succeeds, 34 modules, 292.93 kB JS bundle
- ProjectsPage renders active projects from useProjects hook
- ProjectForm handles both create mode (empty) and edit mode (pre-filled)
- archiveProject removes project from activeProjects by filtering isArchived

## Self-Check: PASSED

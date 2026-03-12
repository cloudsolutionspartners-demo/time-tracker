# Roadmap: Time Tracker

## Overview

Build a Power Apps Code App for enterprise time tracking in five dependency-ordered phases. Phase 1 locks down the Dataverse schema, service layer, and deployment pipeline — the foundation everything else builds on. Phase 2 delivers the two data entry paths (projects + timer/manual entry) that generate all app data. Phase 3 adds the timesheet grid and the employee-submit / admin-approve workflow that gives the data accountability. Phase 4 adds dashboard charts so employees and admins can understand that data. Phase 5 adds PDF export as the final additive feature. Each phase unblocks the next; nothing is built before its dependencies exist.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - Dataverse schema, service layer, app shell, and deployment pipeline verified (completed 2026-03-11)
- [ ] **Phase 2: Core Data Entry** - Project CRUD, start/stop timer with Dataverse persistence, manual time entry
- [ ] **Phase 3: Timesheets + Approval Workflow** - Weekly/monthly grids, employee submit, admin approve/reject
- [ ] **Phase 4: Dashboard + Reporting** - Per-project, trend, team overview, and billable/non-billable charts
- [x] **Phase 5: Exports** - PDF export for employees and admins (completed 2026-03-12)

## Phase Details

### Phase 1: Foundation
**Goal**: The app deploys correctly to Power Apps, reads from Dataverse, detects the current user's role, and navigates between routes — all proven end-to-end before any feature work begins.
**Depends on**: Nothing (first phase)
**Requirements**: FNDN-01, FNDN-02, FNDN-03, FNDN-04
**Success Criteria** (what must be TRUE):
  1. Running `npm run build` produces a `dist/` folder that loads without errors after `pac code push` — no blank screen, no 404 asset errors
  2. The app makes one real Dataverse read call on mount and the result appears in the UI — proving auth, base path, and schema naming all work together
  3. The current user's role (Employee or Admin) is displayed on screen, fetched from Dataverse — not hardcoded
  4. Navigating between at least two routes (e.g., Home and Projects) works correctly in the deployed Power Apps environment without 404 on reload
**Plans:** 2/2 plans complete
Plans:
- [x] 01-01-PLAN.md — Project config, types, DataverseService with typed CRUD
- [x] 01-02-PLAN.md — App shell, HashRouter routing, user role detection, pages

### Phase 2: Core Data Entry
**Goal**: Users can create and manage projects, and log time against them via a persistent start/stop timer or a manual entry form — covering every data input path in the app.
**Depends on**: Phase 1
**Requirements**: PROJ-01, PROJ-02, PROJ-03, PROJ-04, TIME-01, TIME-02, TIME-03, TIME-04, TIME-05, TIME-06
**Success Criteria** (what must be TRUE):
  1. User can create a project with name, description, and billable status, then see it in the active project list
  2. User can edit a project's details and archive it — archived projects no longer appear in the active list but their time entries are preserved
  3. User can start a timer against a project, close the browser, reopen the app, and see the timer resume from the stored start time with correct elapsed time
  4. User can create a manual time entry with project, date, hours, description, and billable flag, then edit or delete it
  5. The project picker in the time entry form shows only active projects
**Plans:** 3/3 plans executed
Plans:
- [x] 02-01-PLAN.md — Utility formatters, useProjects hook, ProjectForm, ProjectsPage
- [x] 02-02-PLAN.md — useTimer hook (persistent timer), useTimeEntries hook (manual entry CRUD)
- [x] 02-03-PLAN.md — TimerWidget, TimeEntryForm, TimeEntryPage, routing wiring

### Phase 3: Timesheets + Approval Workflow
**Goal**: Employees can view their logged time in weekly and monthly grids, submit timesheets for review, and admins can approve or reject submitted timesheets with a reason.
**Depends on**: Phase 2
**Requirements**: TSHT-01, TSHT-02, TSHT-03, TSHT-04, TSHT-05
**Success Criteria** (what must be TRUE):
  1. Employee can navigate to a weekly timesheet view and see their entries laid out by day with daily and weekly totals
  2. Employee can navigate to a monthly timesheet view and see totals for each week and the month
  3. Employee can submit a timesheet and its status changes from Draft to Submitted — preventing further edits to covered entries
  4. Admin can open a submitted timesheet, approve it (status becomes Approved), or reject it with a written reason (status becomes Rejected and the employee can see the reason)
**Plans:** 1/3 plans executed
Plans:
- [ ] 03-01-PLAN.md — Date utilities, DataverseService Timesheet CRUD, useTimesheets hook
- [ ] 03-02-PLAN.md — WeeklyGrid, MonthlyGrid, TimesheetPage with view toggle and submit
- [ ] 03-03-PLAN.md — ApprovalQueue, ApprovalPage, route and navigation wiring

### Phase 4: Dashboard + Reporting
**Goal**: Employees see visual breakdowns of their own time data, and admins additionally see aggregate data across the whole team — all from data that already exists in Dataverse.
**Depends on**: Phase 3
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04
**Success Criteria** (what must be TRUE):
  1. Employee dashboard shows a pie or bar chart of hours logged per project for the selected period
  2. Employee dashboard shows a line chart of daily or weekly hours over time, making trends visible
  3. Employee dashboard shows a chart comparing billable vs non-billable hours
  4. Admin dashboard shows a team overview with total hours per employee across all projects for the selected period
**Plans:** 1/2 plans executed
Plans:
- [ ] 04-01-PLAN.md — Install Recharts, useDashboardData hook with tests, four chart components
- [ ] 04-02-PLAN.md — DashboardPage with period selector and role gating, /dashboard route and nav

### Phase 5: Exports
**Goal**: Employees can export their own timesheet data as a PDF, and admins can export any employee's timesheet data — with no changes to core app state.
**Depends on**: Phase 4
**Requirements**: EXPRT-01, EXPRT-02
**Success Criteria** (what must be TRUE):
  1. Employee can trigger a PDF export of their own timesheet for a chosen period and a valid, readable PDF file downloads to their browser
  2. Admin can select any employee and export that employee's timesheet as a PDF — the export is scoped to the selected employee and period
**Plans:** 2/2 plans complete
Plans:
- [ ] 05-01-PLAN.md — Install jspdf + autotable, exportPdf utility, Export PDF button on TimesheetPage
- [ ] 05-02-PLAN.md — Admin ExportPage with employee selector, /export route and nav link

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 2/2 | Complete   | 2026-03-11 |
| 2. Core Data Entry | 3/3 | In Progress|  |
| 3. Timesheets + Approval Workflow | 1/3 | In Progress|  |
| 4. Dashboard + Reporting | 1/2 | In Progress|  |
| 5. Exports | 2/2 | Complete   | 2026-03-12 |

# Requirements: Time Tracker

**Defined:** 2026-03-12
**Core Value:** Employees can accurately track and submit time entries per project, and admins can review and approve them — reliably and without friction.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Foundation

- [x] **FNDN-01**: Dataverse tables designed and created (Projects, Time Entries, Timesheets)
- [x] **FNDN-02**: DataverseService provides typed CRUD operations for all tables
- [x] **FNDN-03**: App detects current user role (employee vs admin) from Dataverse
- [x] **FNDN-04**: HashRouter navigation with `base: './'` for Power Apps deployment

### Projects

- [x] **PROJ-01**: User can create a new project with name, description, and billable status
- [x] **PROJ-02**: User can edit an existing project
- [x] **PROJ-03**: User can archive a project (hidden from active list, entries preserved)
- [x] **PROJ-04**: User can select from active projects when logging time

### Time Entry

- [ ] **TIME-01**: User can start/stop a timer that tracks elapsed time in real-time
- [ ] **TIME-02**: Timer persists across browser close — app resumes from stored start time on return
- [ ] **TIME-03**: User can create a manual time entry (project, date, hours, description, billable flag)
- [ ] **TIME-04**: User can edit their own time entries
- [ ] **TIME-05**: User can delete their own time entries
- [ ] **TIME-06**: Each time entry has a billable/non-billable flag

### Timesheets

- [x] **TSHT-01**: User can view a weekly timesheet grid showing daily entries with totals
- [x] **TSHT-02**: User can view a monthly timesheet grid with totals
- [x] **TSHT-03**: User can submit a timesheet for approval
- [x] **TSHT-04**: Admin can approve a submitted timesheet
- [x] **TSHT-05**: Admin can reject a submitted timesheet with a reason

### Dashboard

- [x] **DASH-01**: User sees time per project chart (pie/bar)
- [x] **DASH-02**: User sees daily/weekly trend line chart
- [x] **DASH-03**: Admin sees team overview showing hours across all employees
- [x] **DASH-04**: User sees billable vs non-billable split chart

### Export

- [x] **EXPRT-01**: User can export their own timesheet as PDF
- [x] **EXPRT-02**: Admin can export any employee's timesheet as PDF

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Export Formats

- **EXPRT-03**: CSV export of timesheets
- **EXPRT-04**: Excel (.xlsx) export of timesheets

### Convenience

- **CONV-01**: Template/recurring time entries
- **CONV-02**: Duplicate existing entry

### Management

- **MGMT-01**: Manager role (3-tier RBAC: employee, manager, admin)
- **MGMT-02**: Time budgeting / project budget caps

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Custom authentication / login screen | Power Apps handles auth — no auth code needed |
| PCF / ComponentFramework integration | Pure Vite React app — not a PCF component |
| Invoicing / billing generation | Turns tracker into invoicing tool — out of scope |
| Real-time collaboration / live updates | WebSocket complexity not justified for v1 |
| Mobile-native features (offline, push) | Web app — responsive layout only |
| Automatic time capture (screenshots) | Privacy concerns, platform limitations |
| Comments / threaded discussion on entries | Description field sufficient for notes |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FNDN-01 | Phase 1 | Complete (01-01) |
| FNDN-02 | Phase 1 | Complete (01-01) |
| FNDN-03 | Phase 1 | Complete |
| FNDN-04 | Phase 1 | Complete |
| PROJ-01 | Phase 2 | Complete |
| PROJ-02 | Phase 2 | Complete |
| PROJ-03 | Phase 2 | Complete |
| PROJ-04 | Phase 2 | Complete |
| TIME-01 | Phase 2 | Pending |
| TIME-02 | Phase 2 | Pending |
| TIME-03 | Phase 2 | Pending |
| TIME-04 | Phase 2 | Pending |
| TIME-05 | Phase 2 | Pending |
| TIME-06 | Phase 2 | Pending |
| TSHT-01 | Phase 3 | Complete |
| TSHT-02 | Phase 3 | Complete |
| TSHT-03 | Phase 3 | Complete |
| TSHT-04 | Phase 3 | Complete |
| TSHT-05 | Phase 3 | Complete |
| DASH-01 | Phase 4 | Complete |
| DASH-02 | Phase 4 | Complete |
| DASH-03 | Phase 4 | Complete |
| DASH-04 | Phase 4 | Complete |
| EXPRT-01 | Phase 5 | Complete |
| EXPRT-02 | Phase 5 | Complete |

**Coverage:**
- v1 requirements: 25 total
- Mapped to phases: 25
- Unmapped: 0

---
*Requirements defined: 2026-03-12*
*Last updated: 2026-03-12 — FNDN-01, FNDN-02 marked complete after 01-01 execution*

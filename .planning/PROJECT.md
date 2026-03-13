# Time Tracker

## What This Is

A Power Apps Code App for enterprise time tracking. Employees log hours via start/stop timer or manual entry, view weekly/monthly timesheets, submit for approval, and export PDFs. Admins manage projects, approve/reject timesheets, view team dashboards, and export any employee's data. Built with React 18 + TypeScript + Vite, deployed via `pac code push`, backed by Dataverse Web API.

## Core Value

Employees can accurately track and submit time entries per project, and admins can review and approve them — reliably and without friction.

## Requirements

### Validated

- ✓ Dataverse table design (Projects, Time Entries, Timesheets) — v1.0
- ✓ Dataverse Web API integration via fetch() through DataverseService — v1.0
- ✓ Real-time start/stop timer that persists across browser sessions — v1.0
- ✓ Manual time entry form (project, date, hours, description, billable flag) — v1.0
- ✓ Project CRUD (any employee can create/edit/archive projects) — v1.0
- ✓ Weekly timesheet grid showing daily entries — v1.0
- ✓ Monthly timesheet grid with totals — v1.0
- ✓ Timesheet submit/approve workflow (employee submits, admin approves/rejects) — v1.0
- ✓ Dashboard: time per project chart (pie) — v1.0
- ✓ Dashboard: daily/weekly trend chart (line) — v1.0
- ✓ Dashboard: team overview for admins — v1.0
- ✓ Dashboard: billable vs non-billable split — v1.0
- ✓ PDF export of timesheets — v1.0

### Active

- [ ] CSV export of timesheets
- [ ] Excel (.xlsx) export of timesheets
- [ ] Template/recurring time entries
- [ ] Duplicate existing entry

### Out of Scope

- Custom authentication — Power Apps handles auth, no login screen needed
- PCF / ComponentFramework — this is a pure Vite React app
- Manager role — only employee and admin roles for v1 (worked well, keep simple)
- Mobile-native app — web-only, responsive layout
- Real-time collaboration / live updates between users
- Invoicing or billing — just tracking billable vs non-billable, not generating invoices
- Offline mode — real-time Dataverse sync is core pattern

## Context

Shipped v1.0 with 6,014 LOC TypeScript/TSX, 163 tests.
Tech stack: React 18, TypeScript, Vite 8, Recharts, jsPDF, HashRouter.
Deployment: Power Apps Code App via `pac code push` to `dist/`.

- 5 phases, 12 plans executed in a single day
- Dataverse schema: 3 tables (Projects, Time Entries, Timesheets)
- Two roles: Employee and Admin (role detection from Dataverse security roles)
- Timer persists via Dataverse (startTime stored, elapsed derived on mount)
- All Dataverse calls through centralized DataverseService.ts

## Constraints

- **Tech stack**: React 18 + TypeScript + Vite — no PCF, no ComponentFramework
- **Data access**: Dataverse Web API via fetch() only — all calls through `src/services/DataverseService.ts`
- **Deployment**: `pac code push` from `dist/` folder
- **Auth**: Delegated to Power Apps platform — no auth code in the app
- **Build**: `npm run build` outputs to `dist/`, `npm run dev` for local dev

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Timer persists via Dataverse (pause on close) | Avoids losing tracked time if browser closes accidentally | ✓ Good — works reliably with cross-session resume |
| Employees + Admins only (no manager role) | Keep v1 simple — two clear roles | ✓ Good — sufficient for v1 scope |
| Anyone can create projects | Low friction for small teams — revisit if projects proliferate | ✓ Good — simple and functional |
| Submit + approve workflow for timesheets | Ensures accountability — admins review before data is finalized | ✓ Good — complete approve/reject with reasons |
| Dataverse tables designed as part of project | No existing schema — design tables to match app needs | ✓ Good — 3 tables cover all features |
| HashRouter for Power Apps deployment | BrowserRouter breaks on reload in static hosting | ✓ Good — required for pac code push |
| ApprovalPage uses DataverseService directly | Different query semantics (admin all-timesheets) than employee hook | ⚠️ Revisit — created dead code in useTimesheets |
| Admin team overview uses ownerId as label | No extra user lookup query for v1 | ⚠️ Revisit — should show names in v1.1 |
| jspdf-autotable for PDF tables | Functional API, ESM compatible | ✓ Good — required type cast for d.ts mismatch |

---
*Last updated: 2026-03-13 after v1.0 milestone*

# Time Tracker

## What This Is

A Power Apps Code App that lets employees track time spent on projects. Employees log hours using a start/stop timer or manual entry, view weekly/monthly timesheets, and export data. Admins manage projects, view team timesheets, and approve/reject submitted timesheets. Built with React + TypeScript + Vite, deployed via `pac code push`, backed by Dataverse Web API.

## Core Value

Employees can accurately track and submit time entries per project, and admins can review and approve them — reliably and without friction.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Real-time start/stop timer that persists across browser sessions (pauses on close, resumes on return)
- [ ] Manual time entry form (project, date, hours, description, billable flag)
- [ ] Weekly timesheet grid showing daily entries
- [ ] Monthly timesheet grid with totals
- [ ] Timesheet submit/approve workflow (employee submits, admin approves/rejects)
- [ ] Project CRUD (any employee can create/edit/archive projects)
- [ ] Dashboard: time per project chart (pie/bar)
- [ ] Dashboard: daily/weekly trend chart (line)
- [ ] Dashboard: team overview for admins (hours across all employees)
- [ ] Dashboard: billable vs non-billable split
- [ ] CSV export of timesheets (employee exports own, admin exports anyone's)
- [ ] PDF export of timesheets
- [ ] Excel export of timesheets
- [ ] Dataverse table design (Projects, Time Entries, Timesheets, Users/Employees)
- [ ] Dataverse Web API integration via fetch() through DataverseService

### Out of Scope

- Custom authentication — Power Apps handles auth, no login screen needed
- PCF / ComponentFramework — this is a pure Vite React app
- Manager role — only employee and admin roles for v1
- Mobile-native app — web-only, responsive layout
- Real-time collaboration / live updates between users
- Invoicing or billing — just tracking billable vs non-billable, not generating invoices

## Context

- Deployed as a Power Apps Code App using `pac code push` to `dist/`
- Users are already authenticated through Power Apps platform
- Dataverse tables need to be designed from scratch — no existing schema
- Timer state stored in Dataverse (start time saved on start, duration calculated on stop/pause)
- Timer pauses when browser closes; on return, app detects active timer and resumes from stored start time
- Two roles: Employee (logs own time, manages projects, views own dashboard) and Admin (all employee capabilities + team overview, approve/reject timesheets, export anyone's data)
- Billable vs non-billable is a flag on each time entry
- Existing codebase has scaffolding: Vite config, ESLint, basic App component, empty service/hook/component structure

## Constraints

- **Tech stack**: React 18 + TypeScript + Vite — no PCF, no ComponentFramework
- **Data access**: Dataverse Web API via fetch() only — all calls through `src/services/DataverseService.ts`
- **Deployment**: `pac code push` from `dist/` folder
- **Auth**: Delegated to Power Apps platform — no auth code in the app
- **Build**: `npm run build` outputs to `dist/`, `npm run dev` for local dev

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Timer persists via Dataverse (pause on close) | Avoids losing tracked time if browser closes accidentally | — Pending |
| Employees + Admins only (no manager role) | Keep v1 simple — two clear roles | — Pending |
| Anyone can create projects | Low friction for small teams — revisit if projects proliferate | — Pending |
| Submit + approve workflow for timesheets | Ensures accountability — admins review before data is finalized | — Pending |
| Dataverse tables designed as part of project | No existing schema — design tables to match app needs | — Pending |

---
*Last updated: 2026-03-12 after initialization*

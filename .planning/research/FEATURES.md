# Feature Landscape

**Domain:** Time Tracking — employee time logging, project tracking, approval workflows
**Project:** Time Tracker (Power Apps Code App, React + TypeScript + Vite + Dataverse)
**Researched:** 2026-03-12
**Confidence:** MEDIUM — based on training knowledge of Toggl, Clockify, Harvest, Tempo, Jira time tracking. Web research tools unavailable during this session; categorizations reflect stable domain patterns unlikely to have changed significantly.

---

## Table Stakes

Features users expect in any time tracking product. Missing = product feels incomplete or unusable.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Start/stop timer | Core mechanic of time tracking — users expect one-click start/stop | Low | Must be persistent across browser sessions; PROJECT.md specifies Dataverse-stored start time |
| Manual time entry | Timer alone fails for meetings, forgotten tracking, backdated entries | Low | Project, date, hours, description, billable flag — all specified in PROJECT.md |
| Project association | Every entry must belong to a project — otherwise data is unanalyzable | Low | Project field on every entry; Project CRUD required first |
| Weekly timesheet view | Standard view for reviewing what was done — every competitor has weekly grid | Medium | Grid per day of week, grouping entries by date |
| Edit/delete entries | Mistakes happen — no correction = user frustration | Low | CRUD on time entries; must respect approval state |
| Billable / non-billable flag | Standard in any professional time tracker — clients expect it | Low | Boolean flag on each entry; drives dashboard split chart |
| Basic reporting / totals | Users need to see total hours per project, per period — otherwise data is useless | Medium | Aggregate queries on Dataverse; daily/weekly/monthly totals |
| Export (CSV at minimum) | Data portability is expected — users export for payroll, invoicing, compliance | Medium | PROJECT.md lists CSV + PDF + Excel |
| Two-role access model | Employee vs admin separation is universal — without it, all data is exposed | Medium | Power Apps handles auth; app enforces role-based UI/data access |
| Project list / management | Users must be able to see and manage what they are tracking against | Low | Project CRUD — create, edit, archive |

---

## Differentiators

Features that set a product apart. Not universally expected in v1, but add real value.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Timer persists across browser close/reopen | Most web timers lose state on close — this is a pain point users mention explicitly | Medium | Requires Dataverse-stored start_time; on app load, detect active timer and resume display. PROJECT.md specifies this behavior. |
| Submit/approve workflow for timesheets | Adds accountability layer missing in personal trackers — important for enterprise contexts | High | State machine: Draft → Submitted → Approved/Rejected. Admin can reject with reason. Drives data finalization. |
| Team overview dashboard for admins | Personal trackers show only own data — team visibility is a step up | Medium | Aggregates across all employees; requires admin role gate. PROJECT.md specifies this. |
| Billable vs non-billable split chart | Many trackers don't surface billable split prominently — useful for client-billing teams | Low | Pie/bar chart; driven by billable flag already on entries |
| Daily/weekly trend line chart | Shows productivity patterns — more insight than raw totals | Medium | Line chart over time range; requires aggregated daily totals |
| Time per project pie/bar chart | Visual breakdown of where time goes — standard in premium tier products | Medium | Recharts or similar; driven by project-aggregated entry data |
| PDF export | CSV is table stakes; PDF is presentation-ready for clients or management | Medium | Browser print API or jsPDF; requires layout that renders cleanly |
| Excel export | More useful than CSV for non-technical users who want pivot tables | Low-Medium | xlsx library; same data as CSV but with formatting |
| Monthly timesheet grid | Weekly is expected; monthly is an additional view that serves payroll/billing cycles | Medium | More complex grid layout; requires month-level date navigation |

---

## Anti-Features

Features to deliberately NOT build in v1 for this project.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Custom authentication / login screen | Power Apps handles auth — building auth is wasted effort and a security risk | Rely on Power Apps platform auth; read current user from Dataverse context |
| Invoicing / billing generation | Scope creep — turns a time tracker into an invoicing tool, doubling complexity | Track billable flag and totals; leave invoice generation to downstream tools |
| Real-time collaboration / live updates | WebSockets or polling add infrastructure complexity not justified for v1 | Standard request/response; users refresh to see latest data |
| Manager role (3rd role) | Three-role RBAC multiplies UI branching — two roles cover the v1 use case | Employee + Admin only; revisit in v2 if org hierarchy is needed |
| Mobile-native features (offline, push notifications) | Web app in Power Apps context — mobile-specific patterns don't apply here | Responsive layout for mobile browsers; no native APIs |
| PCF / ComponentFramework integration | This is a Vite app, not a PCF component — mixing the two creates build conflicts | Pure Vite React app deployed via pac code push |
| Time budgeting / project budget caps | Useful feature but requires budget data model not in scope — adds significant complexity | Track actuals only; budget comparison is a v2 feature |
| Automatic time capture (screenshots, app tracking) | Privacy concerns, platform limitations, high implementation cost | Manual entry + timer; trust-based tracking is appropriate for enterprise context |
| Recurring / template entries | Convenience feature; adds state and UI complexity for marginal gain in v1 | Duplicate entry manually; add templates only if user feedback demands it |
| Comments / threaded discussion on entries | Turns time tracker into a collaboration tool — not the core value | Description field on each entry is sufficient for notes |

---

## Feature Dependencies

```
Project CRUD
  └── Time Entry (project field is a required FK)
        ├── Timer (start/stop records a Time Entry)
        ├── Manual Entry Form (creates/edits Time Entry)
        ├── Weekly Timesheet View (displays Time Entries by date)
        ├── Monthly Timesheet View (displays Time Entries by month)
        ├── Dashboard Charts (aggregate Time Entries)
        └── Timesheet Submit/Approve Workflow
              └── Admin Team Overview (admin sees submitted timesheets)

Time Entry CRUD
  └── Export (CSV / PDF / Excel)
        └── (Admin) Export anyone's data (requires role gate)

Role Model (Employee vs Admin)
  └── Admin Team Overview Dashboard
  └── Admin Approval/Rejection of Timesheets
  └── Admin export of any employee's data
  └── Employee sees only own data

Timer (persistent)
  └── Dataverse-stored start_time
        └── On-load active timer detection
```

---

## MVP Recommendation

Prioritize this order for a working, useful product at each phase:

1. **Dataverse schema + DataverseService** — nothing works without data layer
2. **Project CRUD** — required FK for all entries
3. **Manual time entry form** — fastest path to logging hours
4. **Timer (start/stop, persistent)** — core mechanic; builds on entry form
5. **Weekly timesheet view** — primary consumption view
6. **Timesheet submit/approve workflow** — accountability layer; unlocks admin value
7. **Basic dashboard (charts)** — project breakdown + billable split
8. **Export (CSV first, then PDF + Excel)** — data portability completes the loop
9. **Admin team overview** — admin role differentiation

**Defer to v2:**
- Monthly view (useful but weekly covers most use cases in v1)
- Template/recurring entries
- Time budgeting
- Manager role

---

## Feature Interaction Notes

- **Timer and manual entry share the same data model** — a timer stop creates a Time Entry, and a manual entry is also a Time Entry. Design the entry model once and reuse it for both paths.
- **Billable flag drives two features** — the dashboard billable/non-billable split chart and the export (where clients filter billable-only). Ensure it's first-class on the entry form.
- **Approval workflow gates export meaningfulness** — exporting draft/unapproved entries gives inconsistent data. Consider whether exports should filter by status or include status as a column.
- **Role model determines 40%+ of UI branching** — establish role detection early (via Dataverse current user record) so every subsequent feature can gate correctly without refactoring.
- **Timer persistence requires optimistic UI** — the displayed running time is local (incrementing counter), while the authoritative start_time is in Dataverse. On page load, calculate elapsed time from stored start_time. This is a distinct implementation concern from creating the timer UI.

---

## Sources

- Training knowledge of time tracking domain (Toggl, Clockify, Harvest, Tempo, Everhour, Jira time tracking) — MEDIUM confidence
- PROJECT.md feature list cross-referenced against domain patterns — HIGH confidence for in-scope features
- Web research tools unavailable during this session — no external URLs to cite
- Categorizations reflect stable industry patterns (10+ years of time tracking product maturity) and are unlikely to have shifted materially

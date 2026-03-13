# Milestones

## v1.0 MVP (Shipped: 2026-03-13)

**Phases completed:** 5 phases, 12 plans
**Lines of code:** 6,014 TypeScript/TSX
**Tests:** 163 passing across 18 test files
**Timeline:** 2026-03-12 (single day build)
**Git range:** feat(01-01) → feat(05-02)

**Delivered:** Full enterprise time tracking app — timer, manual entry, timesheets, approval workflow, dashboard charts, and PDF exports.

**Key accomplishments:**
1. Dataverse schema, typed CRUD service layer, and Power Apps deployment pipeline
2. Project CRUD with inline forms and persistent start/stop timer with cross-session resume
3. Weekly/monthly timesheet grids with employee submit and admin approve/reject workflow
4. Interactive dashboard with 4 Recharts chart types and admin team overview
5. PDF export for employees (from timesheet) and admin employee-selector export page

### Known Tech Debt
- `useTimesheets.approveTimesheet/rejectTimesheet` are dead code (ApprovalPage uses DataverseService directly)
- ExportPage missing `userLoading` guard (brief UI flash during auth)
- `formatDateShort` in formatters.ts is unused dead code

---


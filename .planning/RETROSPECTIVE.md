# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.0 — MVP

**Shipped:** 2026-03-13
**Phases:** 5 | **Plans:** 12 | **Tests:** 163

### What Was Built
- Dataverse schema, typed CRUD service layer, and Power Apps deployment pipeline
- Project CRUD, persistent start/stop timer, and manual time entry
- Weekly/monthly timesheet grids with employee submit and admin approve/reject
- Interactive dashboard with 4 Recharts chart types and admin team overview
- PDF export for employees and admin employee-selector export

### What Worked
- Dependency-ordered phases ensured each phase built cleanly on the last
- TDD approach (hooks tested first, then UI) caught issues early
- Centralized DataverseService pattern made all Dataverse calls consistent
- AbortController + cancelled flag pattern prevented StrictMode double-fetch issues
- Pre-aggregated data pattern for charts (hook aggregates, component renders) kept components simple

### What Was Inefficient
- ROADMAP.md and REQUIREMENTS.md checkbox updates fell behind execution — phases 2-4 not marked complete
- SUMMARY frontmatter missing requirements (PROJ-01-04, TIME-06) — bookkeeping gap caught only at audit
- Dead code in useTimesheets (approveTimesheet/rejectTimesheet) created when ApprovalPage used DataverseService directly
- Phase progress table in ROADMAP.md showed wrong plan counts for phases 3 and 4

### Patterns Established
- `_ownerid_value` OData convention for lookup filters (not custom column names)
- `vi.fn() as unknown as` cast pattern for TypeScript verbatimModuleSyntax compatibility
- Admin pages use DataverseService directly when query semantics differ from employee hooks
- In-page role gating (render "Access Denied" inline, not redirect)
- `toDateString` using local date parts (never toISOString) to avoid UTC timezone shift

### Key Lessons
1. Update ROADMAP.md checkboxes and REQUIREMENTS.md traceability immediately after plan execution — audit found 15+ stale entries
2. When a page bypasses a hook for different query semantics, remove unused hook methods to avoid dead code accumulation
3. Type declaration mismatches in third-party libraries (jspdf-autotable) should be documented in decisions immediately

### Cost Observations
- Model mix: balanced profile (opus for planning/verification, sonnet for execution)
- Sessions: Multiple sessions across 1 day
- Notable: All 12 plans executed and verified in a single day

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Phases | Plans | Key Change |
|-----------|--------|-------|------------|
| v1.0 | 5 | 12 | Initial build — established all patterns |

### Cumulative Quality

| Milestone | Tests | LOC | Tech Debt Items |
|-----------|-------|-----|-----------------|
| v1.0 | 163 | 6,014 | 9 (3 dead code, 3 doc gaps, 3 minor UI) |

### Top Lessons (Verified Across Milestones)

1. Keep documentation in sync with execution — stale checkboxes accumulate fast
2. TDD for hooks, then UI integration — catches data flow issues before visual debugging

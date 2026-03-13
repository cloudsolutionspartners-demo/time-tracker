---
phase: 3
slug: timesheets-approval-workflow
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.0.18 + @testing-library/react ^16.3.2 |
| **Config file** | `vitest.config.ts` (project root) — environment: jsdom, globals: true, setupFiles: src/test-setup.ts |
| **Quick run command** | `npm test` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 0 | TSHT-01, TSHT-02 | unit | `npm test -- dateUtils` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 0 | TSHT-03, TSHT-04, TSHT-05 | unit | `npm test -- useTimesheets` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 1 | TSHT-01 | unit (RTL) | `npm test -- WeeklyGrid` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 1 | TSHT-02 | unit (RTL) | `npm test -- MonthlyGrid` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 2 | TSHT-03 | unit (RTL) | `npm test -- TimesheetPage` | ❌ W0 | ⬜ pending |
| 03-03-02 | 03 | 2 | TSHT-04, TSHT-05 | unit (RTL) | `npm test -- ApprovalQueue` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/utils/dateUtils.ts` — `getWeekStart`, `getWeekDays`, `getMonthWeeks`, `bucketByDay`
- [ ] `src/utils/__tests__/dateUtils.test.ts` — unit tests for all date utilities (TSHT-01, TSHT-02)
- [ ] `src/hooks/__tests__/useTimesheets.test.ts` — covers TSHT-03, TSHT-04, TSHT-05 with mocked DataverseService
- [ ] `src/components/__tests__/WeeklyGrid.test.tsx` — RTL render test for TSHT-01
- [ ] `src/components/__tests__/MonthlyGrid.test.tsx` — RTL render test for TSHT-02
- [ ] `src/components/__tests__/ApprovalQueue.test.tsx` — RTL render test for TSHT-05

*Existing test infrastructure — vitest.config.ts, jsdom, @testing-library/react, test-setup.ts — is fully in place. No framework install needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual grid layout matches weekly/monthly design | TSHT-01, TSHT-02 | Visual appearance | Open /timesheets, verify grid renders correctly |
| Dataverse round-trip for timesheet CRUD | TSHT-03, TSHT-04, TSHT-05 | Requires live Dataverse | Submit/approve/reject in connected environment |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

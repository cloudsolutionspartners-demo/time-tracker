---
phase: 4
slug: dashboard-reporting
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.x + React Testing Library 16.x |
| **Config file** | `vitest.config.ts` (existing) |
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
| 04-01-01 | 01 | 0 | DASH-01, DASH-02, DASH-04 | unit | `npm test -- src/hooks/__tests__/useDashboardData.test.ts` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 0 | DASH-03 | unit | `npm test -- src/pages/__tests__/DashboardPage.test.tsx` | ❌ W0 | ⬜ pending |
| 04-01-03 | 01 | 0 | ALL | infra | `npm test` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/hooks/__tests__/useDashboardData.test.ts` — stubs for DASH-01, DASH-02, DASH-04
- [ ] `src/pages/__tests__/DashboardPage.test.tsx` — stubs for DASH-03
- [ ] `ResizeObserver` stub in `src/test-setup.ts` — required for Recharts in jsdom
- [ ] `recharts` installed: `npm install recharts`

*Wave 0 must complete before Wave 1 execution begins.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Chart renders visually correct (colors, labels) | ALL | Visual verification | Open /dashboard, verify each chart renders with correct colors and labels |
| Responsive layout in Power Apps iframe | ALL | Environment-specific | Deploy to Power Apps, verify charts resize correctly |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

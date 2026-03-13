---
phase: 1
slug: foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (to be installed in Wave 0) |
| **Config file** | `vitest.config.ts` (Wave 0 creates) |
| **Quick run command** | `npx vitest run` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 1 | FNDN-01 | manual | N/A — environment/schema validation | N/A | ⬜ pending |
| 1-02-01 | 02 | 1 | FNDN-02 | unit | `npx vitest run DataverseService` | ❌ W0 | ⬜ pending |
| 1-03-01 | 03 | 1 | FNDN-03 | unit (mocked) | `npx vitest run useCurrentUser` | ❌ W0 | ⬜ pending |
| 1-04-01 | 04 | 2 | FNDN-04 | smoke (manual) | Manual: navigate routes, hard refresh | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` — vitest configuration with jsdom environment
- [ ] `npm install --save-dev vitest @testing-library/react @testing-library/jest-dom jsdom` — test framework install
- [ ] `src/services/DataverseService.test.ts` — stubs for FNDN-02 (mocks global fetch)
- [ ] `src/hooks/useCurrentUser.test.ts` — stubs for FNDN-03 (mocks DataverseService)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Dataverse tables exist with correct columns | FNDN-01 | Environment state, not code | Inspect maker portal or run successful Dataverse read |
| Routes work after `pac code push` | FNDN-04 | Requires deployed Power Apps environment | Navigate to #/projects, hard refresh, verify no 404 |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

---
phase: 2
slug: core-data-entry
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.0.18 + @testing-library/react ^16.3.2 |
| **Config file** | `vitest.config.ts` (project root) |
| **Quick run command** | `npm test` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 2-01-01 | 01 | 1 | PROJ-01 | unit | `npm test -- useProjects` | ❌ W0 | ⬜ pending |
| 2-01-02 | 01 | 1 | PROJ-02 | unit | `npm test -- useProjects` | ❌ W0 | ⬜ pending |
| 2-01-03 | 01 | 1 | PROJ-03 | unit | `npm test -- useProjects` | ❌ W0 | ⬜ pending |
| 2-01-04 | 01 | 1 | PROJ-04 | unit | `npm test -- useProjects` | ❌ W0 | ⬜ pending |
| 2-02-01 | 02 | 1 | TIME-01 | unit | `npm test -- useTimer` | ❌ W0 | ⬜ pending |
| 2-02-02 | 02 | 1 | TIME-02 | unit | `npm test -- useTimer` | ❌ W0 | ⬜ pending |
| 2-03-01 | 03 | 1 | TIME-03 | unit | `npm test -- useTimeEntries` | ❌ W0 | ⬜ pending |
| 2-03-02 | 03 | 1 | TIME-04 | unit | `npm test -- useTimeEntries` | ❌ W0 | ⬜ pending |
| 2-03-03 | 03 | 1 | TIME-05 | unit | `npm test -- useTimeEntries` | ❌ W0 | ⬜ pending |
| 2-03-04 | 03 | 1 | TIME-06 | unit | `npm test -- TimeEntryForm` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/hooks/__tests__/useProjects.test.ts` — stubs for PROJ-01 through PROJ-04
- [ ] `src/hooks/__tests__/useTimeEntries.test.ts` — stubs for TIME-03, TIME-04, TIME-05
- [ ] `src/hooks/__tests__/useTimer.test.ts` — stubs for TIME-01, TIME-02 (requires `vi.useFakeTimers()`)
- [ ] `src/components/__tests__/TimeEntryForm.test.tsx` — stub for TIME-06
- [ ] `src/utils/formatters.test.ts` — stubs for `formatElapsed` and `formatHours`

*Existing infrastructure — vitest.config.ts, jsdom, @testing-library/react — is already in place. No framework install needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Timer resumes after browser close | TIME-02 | Requires real browser lifecycle | 1. Start timer 2. Close browser 3. Reopen app 4. Verify timer shows correct elapsed |
| Lookup field write format | PROJ-01, TIME-03 | Requires real Dataverse | POST a record with projectId; verify it links correctly |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

---
phase: 5
slug: exports
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.x |
| **Config file** | `vitest.config.ts` (root) |
| **Quick run command** | `npx vitest run src/utils/__tests__/exportPdf.test.ts` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/utils/__tests__/exportPdf.test.ts`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 0 | EXPRT-01 | unit | `npx vitest run src/utils/__tests__/exportPdf.test.ts` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 0 | EXPRT-02 | unit | `npx vitest run src/pages/__tests__/ExportPage.test.tsx` | ❌ W0 | ⬜ pending |
| 05-01-03 | 01 | 1 | EXPRT-01 | unit | `npx vitest run src/utils/__tests__/exportPdf.test.ts` | ❌ W0 | ⬜ pending |
| 05-01-04 | 01 | 1 | EXPRT-01 | unit | `npx vitest run src/pages/__tests__/TimesheetPage.test.tsx` | ✅ | ⬜ pending |
| 05-02-01 | 02 | 1 | EXPRT-02 | unit | `npx vitest run src/pages/__tests__/ExportPage.test.tsx` | ❌ W0 | ⬜ pending |
| 05-02-02 | 02 | 1 | EXPRT-02 | unit | `npx vitest run src/pages/__tests__/ExportPage.test.tsx` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/utils/__tests__/exportPdf.test.ts` — stubs for EXPRT-01 utility logic
- [ ] `src/pages/__tests__/ExportPage.test.tsx` — stubs for EXPRT-02 admin page
- [ ] `npm install jspdf jspdf-autotable` — neither package is in package.json yet

*Existing infrastructure covers test framework (Vitest already configured).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PDF opens and is readable in browser viewer | EXPRT-01, EXPRT-02 | PDF rendering quality cannot be verified programmatically | 1. Trigger export 2. Open downloaded PDF 3. Verify table layout, headers, data rows visible |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

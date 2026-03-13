# Phase 5: Exports - Research

**Researched:** 2026-03-12
**Domain:** Client-side PDF generation in Vite/React/TypeScript
**Confidence:** MEDIUM-HIGH

---

## Summary

Phase 5 adds PDF export of timesheet data. Employees export their own data; admins can export any employee's data for a chosen period. No new Dataverse tables are needed — the export reads existing TimeEntry data already fetched by hooks.

The standard stack is `jspdf` (v4.2.0) + `jspdf-autotable` (v5.x) for client-side PDF generation with tables. Both libraries ship bundled TypeScript types. The project runs Vite 8 beta with Rolldown, which has known compatibility quirks with CommonJS packages: jspdf-autotable v5 solves this by switching to pure ESM named exports. The correct import pattern for this project is `import { jsPDF } from 'jspdf'` and `import { autoTable } from 'jspdf-autotable'`, called as `autoTable(doc, {...})` — not `doc.autoTable(...)`.

The export feature requires no routing changes: it is a utility function invoked from a button within existing pages. Employee export lives on TimesheetPage; admin export lives on a new ExportPage (or can be added to ApprovalPage — see discretion area below). No app state changes: export reads data already loaded in the component, calls `doc.save()` which triggers a browser download, and returns.

**Primary recommendation:** Use `jspdf` 4.x + `jspdf-autotable` v5 with named ESM imports. Wrap generation in a pure utility function `src/utils/exportPdf.ts`. Test the utility with unit tests (no DOM needed); test page-level button with RTL integration tests that mock the utility.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| EXPRT-01 | User can export their own timesheet as PDF | `exportTimesheetPdf(entries, projects, period, userName)` utility called from TimesheetPage; uses jspdf + autotable |
| EXPRT-02 | Admin can export any employee's timesheet as PDF | Admin-only ExportPage (or section) with employee selector; fetches entries for chosen employee via DataverseService.getTimeEntries(ownerFilter); calls same utility |
</phase_requirements>

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| jspdf | 4.2.0 | PDF document creation, save-to-browser | Dominant client-side PDF lib; ships own TypeScript types; ESM-compatible in v4+ |
| jspdf-autotable | 5.x (latest 5.0.7) | Structured table rendering in jsPDF docs | De-facto companion; v5 ships pure ESM named exports, eliminating all Vite/Rolldown compat issues |

### Supporting (already in project)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| DataverseService | internal | Fetching TimeEntry data for admin export | Admin flow fetches employee-scoped entries via `getTimeEntries(filter)` |
| useTimeEntries | internal hook | Employee self-export reuses already-loaded data | No new network calls for employee path |
| useCurrentUser | internal hook | Gate export button by role; embed user name in filename | Already used in all pages |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| jspdf + autotable | @react-pdf/renderer | React-PDF is better for complex layouts and branded documents but requires a separate render tree, more setup; jspdf+autotable is simpler for tabular data |
| jspdf + autotable | pdfmake | pdfmake has better declarative table support but larger bundle and fewer Vite 8 ESM compatibility signals |
| client-side PDF | server-side PDF via Power Automate | Clean separation but adds cloud dependency, latency, and v2 scope complexity |

**Installation:**
```bash
npm install jspdf jspdf-autotable
```

---

## Architecture Patterns

### Recommended Project Structure

No new directories needed. One new utility file, one new page (admin export):

```
src/
├── utils/
│   └── exportPdf.ts         # NEW — pure function, no React dependency
├── pages/
│   ├── TimesheetPage.tsx    # MODIFIED — add Export button for EXPRT-01
│   └── ExportPage.tsx       # NEW — admin export UI for EXPRT-02
├── App.tsx                  # MODIFIED — add /export route
└── components/
    └── AppShell.tsx         # MODIFIED — add Export nav link (admin-only)
```

### Pattern 1: Pure Export Utility Function

**What:** `exportPdf.ts` takes plain data and generates + saves a PDF. No React, no hooks, no Dataverse. Keeps the function pure and synchronous-friendly, easy to unit-test.

**When to use:** Always — decouples PDF logic from component lifecycle.

**Example:**
```typescript
// src/utils/exportPdf.ts
// Source: jspdf-autotable v5 ESM named import pattern
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import type { TimeEntry, Project } from '../types/DataverseTypes'

export interface ExportOptions {
  entries: TimeEntry[]
  projects: Project[]
  periodLabel: string   // e.g. "2026-03-01 to 2026-03-31"
  employeeName: string
}

export function exportTimesheetPdf(opts: ExportOptions): void {
  const { entries, projects, periodLabel, employeeName } = opts
  const doc = new jsPDF()

  doc.setFontSize(16)
  doc.text(`Timesheet: ${employeeName}`, 14, 20)
  doc.setFontSize(11)
  doc.text(`Period: ${periodLabel}`, 14, 28)

  const projectMap = new Map(projects.map(p => [p.id, p.name]))

  const rows = entries.map(e => [
    e.date.split('T')[0],
    projectMap.get(e.projectId) ?? e.projectId,
    String(e.hours),
    e.isBillable ? 'Yes' : 'No',
    e.description ?? '',
  ])

  autoTable(doc, {
    startY: 35,
    head: [['Date', 'Project', 'Hours', 'Billable', 'Description']],
    body: rows,
  })

  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0)
  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
  doc.text(`Total Hours: ${totalHours}`, 14, finalY + 8)

  const safeName = employeeName.replace(/\s+/g, '_')
  doc.save(`timesheet_${safeName}_${periodLabel}.pdf`)
}
```

> Note: `doc.lastAutoTable.finalY` is the v3 pattern. In v5 with the functional API, `autoTable(doc, {...})` returns a table object with `finalY` directly. Prefer: `const table = autoTable(doc, {...}); doc.text(..., table.finalY + 8)`.

### Pattern 2: Employee Export Button in TimesheetPage

**What:** Add an "Export PDF" button to the existing TimesheetPage header. It reads the entries already loaded in state, resolves the period label from current view state, and calls `exportTimesheetPdf`.

**When to use:** EXPRT-01 — employee self-export. No new fetch needed.

```tsx
// Inside TimesheetPage — button in timesheet-page-header
import { exportTimesheetPdf } from '../utils/exportPdf'

function handleExport() {
  exportTimesheetPdf({
    entries: view === 'weekly' ? weeklyEntries : monthlyEntries,
    projects,
    periodLabel: view === 'weekly'
      ? formatWeekRange(currentWeekStart)
      : currentMonth,
    employeeName: user?.fullName ?? 'Unknown',
  })
}

// In JSX:
<button className="btn-secondary" onClick={handleExport}>
  Export PDF
</button>
```

### Pattern 3: Admin ExportPage with Employee Selector

**What:** A new `/export` route. Admin picks an employee from a dropdown (fetched list of all system users or derived from existing timesheet data), picks a period, then clicks Export. Fetches that employee's time entries, calls `exportTimesheetPdf`.

**When to use:** EXPRT-02 — admin export of any employee's data.

**Employee data source decision (Claude's discretion):**

Option A — derive employee list from existing `getTimeEntries()` (all entries, unique ownerIds). Lightweight, no extra API call, but labels are ownerIds not names unless mapped.

Option B — query `systemusers` endpoint from DataverseService. Requires a new service method. Gives real full names.

**Recommendation:** Use Option A for v1 since DashboardPage already aggregates by ownerId without name lookup (established precedent in STATE.md: "Admin team overview aggregates by ownerId as label — no extra user lookup query for v1"). Keep consistent.

```tsx
// src/pages/ExportPage.tsx — skeleton pattern
export default function ExportPage() {
  const { user } = useCurrentUser()
  const [allEntries, setAllEntries] = useState<TimeEntry[]>([])
  const [selectedOwner, setSelectedOwner] = useState<string>('')
  const [from, setFrom] = useState<string>(...)
  const [to, setTo] = useState<string>(...)

  // Fetch all entries once (admin only) — mirrors DashboardPage pattern
  useEffect(() => {
    if (!user || user.role !== 'admin') return
    let cancelled = false
    DataverseService.getTimeEntries().then(res => {
      if (!cancelled) setAllEntries(res.value)
    })
    return () => { cancelled = true }
  }, [user])

  const ownerIds = [...new Set(allEntries.map(e => e.ownerId))]

  function handleExport() {
    const filtered = allEntries.filter(
      e => e.ownerId === selectedOwner &&
           e.date >= from && e.date <= to
    )
    exportTimesheetPdf({
      entries: filtered,
      projects,
      periodLabel: `${from} to ${to}`,
      employeeName: selectedOwner,  // ownerId as label (v1 precedent)
    })
  }
  // ...
}
```

### Anti-Patterns to Avoid

- **`doc.autoTable(...)` method-chaining:** The old v3/v4 plugin pattern. In v5 with named ESM imports, use `autoTable(doc, {...})` as a function call. The method may not exist when using named imports.
- **`import 'jspdf-autotable'` side-effect import:** The old mutation-based pattern; breaks with Vite tree-shaking and Rolldown.
- **Calling `doc.save()` inside a `useEffect` or async function unnecessarily:** `exportTimesheetPdf` is synchronous and safe to call directly from a click handler.
- **Generating PDF from DOM/HTML via `html2canvas`:** Adds canvas capture overhead and layout dependency. Use programmatic data instead.
- **Creating a new Dataverse fetch inside the employee export:** Employee TimesheetPage already has entries loaded. Reuse them.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Table layout in PDF | Custom grid-drawing with `doc.line()` and `doc.text()` | jspdf-autotable | Column widths, cell padding, page breaks, alternating rows — all edge-case-heavy |
| PDF save/download | `URL.createObjectURL` + anchor click | `doc.save(filename)` (jspdf built-in) | `doc.save()` handles cross-browser download initiation including Safari |
| Page break calculation | Manual y-position tracking | autotable handles it automatically | Multi-page tables with continued headers are non-trivial |

**Key insight:** The only code to write is data transformation (entries array → table rows). Everything else — rendering, pagination, download — is library territory.

---

## Common Pitfalls

### Pitfall 1: Wrong import pattern causing "autoTable is not a function"

**What goes wrong:** Using `import autoTable from 'jspdf-autotable'` (default import) or `import 'jspdf-autotable'` (side-effect) then calling `doc.autoTable(...)`. Fails silently or throws at runtime.

**Why it happens:** Vite/Rolldown may tree-shake the side-effect import, or the default export is not the function in v5.

**How to avoid:** Use named imports exclusively:
```typescript
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
// then: autoTable(doc, { ... })
```

**Warning signs:** Build succeeds but clicking Export throws `TypeError: doc.autoTable is not a function`.

### Pitfall 2: Vite 8 beta + Rolldown CJS interop

**What goes wrong:** jspdf (v4.2.0) ships both CJS and ESM. Rolldown (Vite 8 beta's bundler) may not convert the CJS fallback cleanly if tree-shaking is aggressive.

**Why it happens:** Rolldown replaces esbuild/Rollup. jsPDF v4.2.0 added `"default"` property to its exports map specifically to fix this, but Vite 8 beta is still in beta.

**How to avoid:** If build errors occur, add to `vite.config.ts`:
```typescript
optimizeDeps: {
  include: ['jspdf', 'jspdf-autotable'],
}
```

**Warning signs:** `npm run build` fails with ESM/CJS interop errors referencing jspdf; dev works but build fails.

### Pitfall 3: `doc.lastAutoTable` undefined in v5

**What goes wrong:** Accessing `doc.lastAutoTable.finalY` to position text after the table. This is the v3 plugin-augmented property and may not be set when using the functional API.

**Why it happens:** The functional API (`autoTable(doc, {...})`) returns the table object directly. The return value should be used.

**How to avoid:**
```typescript
const table = autoTable(doc, { ... })
doc.text(`Total: ${total}`, 14, table.finalY + 8)
```

**Warning signs:** `Cannot read properties of undefined (reading 'finalY')` at runtime.

### Pitfall 4: Date filtering inconsistency

**What goes wrong:** Admin ExportPage filters entries by date range but uses inconsistent comparison (e.g., mixing ISO string with locale string).

**Why it happens:** `TimeEntry.date` is stored as ISO string. Lexicographic comparison works only when both sides are `YYYY-MM-DD` substrings.

**How to avoid:** Use the same pattern established in useDashboardData and DashboardPage: `e.date >= from && e.date <= to` where `from` and `to` are `YYYY-MM-DD` strings. Strip time component: `e.date.split('T')[0]` if needed.

---

## Code Examples

Verified patterns from official sources:

### Core jspdf + autotable v5 pattern
```typescript
// Source: jsPDF-AutoTable v5 ESM named import (github.com/simonbengtsson/jsPDF-AutoTable/releases)
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

const doc = new jsPDF()
const table = autoTable(doc, {
  head: [['Date', 'Project', 'Hours', 'Billable']],
  body: [
    ['2026-03-01', 'Alpha', '4', 'Yes'],
    ['2026-03-02', 'Beta',  '3', 'No'],
  ],
})
doc.text(`Total: 7h`, 14, table.finalY + 8)
doc.save('timesheet.pdf')
```

### Vitest unit test for exportPdf utility
```typescript
// src/utils/__tests__/exportPdf.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock jspdf and jspdf-autotable before importing utility
vi.mock('jspdf', () => ({
  jsPDF: vi.fn(() => ({
    setFontSize: vi.fn(),
    text: vi.fn(),
    save: vi.fn(),
  })),
}))

vi.mock('jspdf-autotable', () => ({
  autoTable: vi.fn(() => ({ finalY: 100 })),
}))

import { exportTimesheetPdf } from '../exportPdf'
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

describe('exportTimesheetPdf', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('creates a jsPDF document and calls save', () => {
    exportTimesheetPdf({
      entries: [],
      projects: [],
      periodLabel: '2026-03-01 to 2026-03-31',
      employeeName: 'Jane Doe',
    })
    expect(jsPDF).toHaveBeenCalledOnce()
    const instance = (jsPDF as unknown as ReturnType<typeof vi.fn>).mock.results[0].value
    expect(instance.save).toHaveBeenCalledWith(expect.stringContaining('Jane_Doe'))
  })

  it('passes entries as table rows to autoTable', () => {
    const entries = [{
      id: '1', projectId: 'p1', date: '2026-03-01T00:00:00Z',
      hours: 4, description: 'work', isBillable: true,
      timerStart: null, ownerId: 'u1', createdOn: '',
    }]
    const projects = [{ id: 'p1', name: 'Alpha', description: null, isBillable: true, isArchived: false, createdOn: '' }]
    exportTimesheetPdf({ entries, projects, periodLabel: 'March', employeeName: 'Jane' })
    expect(autoTable).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ body: [['2026-03-01', 'Alpha', '4', 'Yes', 'work']] }),
    )
  })
})
```

### RTL page test pattern for Export button
```typescript
// Mock the utility so no real PDF is generated in tests
vi.mock('../../utils/exportPdf', () => ({
  exportTimesheetPdf: vi.fn(),
}))

import { exportTimesheetPdf } from '../../utils/exportPdf'

it('calls exportTimesheetPdf when Export PDF button is clicked', async () => {
  // ... render TimesheetPage with mocked hooks ...
  await userEvent.click(screen.getByRole('button', { name: /export pdf/i }))
  expect(exportTimesheetPdf).toHaveBeenCalledOnce()
})
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `import 'jspdf-autotable'` side-effect then `doc.autoTable(...)` | `import { autoTable } from 'jspdf-autotable'` then `autoTable(doc, {...})` | v5.0.0 (Feb 2025) | Eliminates Vite/Rolldown CJS compat issues |
| `@types/jspdf` separate package | Types bundled in jspdf package | jspdf v2+ | No separate `@types/` install needed |
| `jsPDF.API.autoTable` plugin mutation | Functional API with return value | autotable v5.0.0 | `table.finalY` accessible from return value without casting |

**Deprecated/outdated:**
- `doc.autoTable(...)`: Only works with the old side-effect import + applyPlugin pattern; avoid in new code using v5 named imports.
- `import { applyPlugin } from 'jspdf-autotable'; applyPlugin(jsPDF)`: Works but is the compatibility shim, not the recommended path for new projects.
- `doc.lastAutoTable.finalY`: Plugin-augmented property; use `table.finalY` from return value in v5.

---

## Open Questions

1. **Vite 8 beta + jsPDF build compatibility (exact)**
   - What we know: jsPDF v4.2.0 added `"default"` export entry for better ESM; jspdf-autotable v5 is pure ESM. Vite 8 beta uses Rolldown.
   - What's unclear: Whether Rolldown in Vite 8.0.0-beta.13 (the exact pinned version) cleanly handles jsPDF v4.2.0 CJS/ESM dual package without `optimizeDeps` hints.
   - Recommendation: Attempt plain install first. If `npm run build` errors on jspdf, add `optimizeDeps: { include: ['jspdf', 'jspdf-autotable'] }` to `vite.config.ts`. Document the resolution in STATE.md decisions.

2. **Admin employee selector label quality**
   - What we know: Established precedent (DashboardPage) uses ownerId as label, no user lookup for v1.
   - What's unclear: Whether showing raw GUIDs as the dropdown option is acceptable UX for the admin.
   - Recommendation: For v1, follow the established pattern. If UX is unacceptable, add a `getSystemUsers()` DataverseService method — but treat this as an optional enhancement, not a blocker.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.x |
| Config file | `vitest.config.ts` (root) |
| Quick run command | `npx vitest run src/utils/__tests__/exportPdf.test.ts` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| EXPRT-01 | Export PDF button calls `exportTimesheetPdf` with current entries and employee name | unit (page) | `npx vitest run src/pages/__tests__/TimesheetPage.test.tsx` | Already exists — Wave 0 adds export button cases |
| EXPRT-01 | `exportTimesheetPdf` creates PDF doc and calls `doc.save()` | unit (utility) | `npx vitest run src/utils/__tests__/exportPdf.test.ts` | Wave 0 gap |
| EXPRT-01 | `exportTimesheetPdf` passes correct rows to autoTable | unit (utility) | `npx vitest run src/utils/__tests__/exportPdf.test.ts` | Wave 0 gap |
| EXPRT-02 | Admin ExportPage renders employee selector and Export button | unit (page) | `npx vitest run src/pages/__tests__/ExportPage.test.tsx` | Wave 0 gap |
| EXPRT-02 | Admin can trigger export scoped to selected employee | unit (page) | `npx vitest run src/pages/__tests__/ExportPage.test.tsx` | Wave 0 gap |
| EXPRT-02 | Non-admin is denied access to ExportPage | unit (page) | `npx vitest run src/pages/__tests__/ExportPage.test.tsx` | Wave 0 gap |

### Sampling Rate

- **Per task commit:** `npx vitest run src/utils/__tests__/exportPdf.test.ts`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/utils/__tests__/exportPdf.test.ts` — covers EXPRT-01 utility logic
- [ ] `src/pages/__tests__/ExportPage.test.tsx` — covers EXPRT-02 admin page
- [ ] Install: `npm install jspdf jspdf-autotable` — neither package is in package.json yet

---

## Sources

### Primary (HIGH confidence)
- [jsPDF GitHub releases](https://github.com/parallax/jsPDF/releases) — confirmed v4.2.0 latest stable, ESM default export fix
- [jsPDF-AutoTable GitHub issue #997](https://github.com/simonbengtsson/jsPDF-AutoTable/issues/997) — confirmed v5 named export ESM API design
- [jsPDF-AutoTable GitHub releases](https://github.com/simonbengtsson/jsPDF-AutoTable/releases) — confirmed v5.0.0 shipped named ESM exports, v5.0.7 is latest

### Secondary (MEDIUM confidence)
- [npm-compare: jspdf vs @react-pdf/renderer vs pdfmake](https://npm-compare.com/@react-pdf/renderer,jspdf,pdfmake,react-pdf) — tradeoff comparison, verified against multiple sources
- [Vite GitHub issue #11496](https://github.com/vitejs/vite/issues/11496) — documents jsPDF build failure patterns with Vite CJS interop
- [jsPDF-AutoTable issue #860](https://github.com/simonbengtsson/jsPDF-AutoTable/issues/860) — confirms "autoTable is not a function" root cause with Vite tree-shaking

### Tertiary (LOW confidence)
- WebSearch results on Vite 8 + Rolldown + jspdf specific combination — no direct official confirmation; marked for validation during Wave 0 install step

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — jsPDF v4.2.0 and autotable v5.0.7 confirmed via GitHub releases
- Architecture: HIGH — patterns derived from existing codebase (DashboardPage, ApprovalPage) + library API
- Pitfalls: MEDIUM — Vite 8 beta Rolldown CJS/ESM interop is unconfirmed for exact pinned version; all other pitfalls verified
- Test patterns: HIGH — follows established project patterns from DashboardPage.test.tsx

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (jspdf-autotable v5 is stable; jsPDF v4 is stable; Vite 8 beta may change)

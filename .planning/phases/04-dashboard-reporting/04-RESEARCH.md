# Phase 4: Dashboard + Reporting - Research

**Researched:** 2026-03-12
**Domain:** React data visualization / charting (Recharts), client-side data aggregation
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-01 | User sees time per project chart (pie/bar) | Recharts `PieChart`/`BarChart` + `useMemo` aggregation of existing `TimeEntry[]` by `projectId` |
| DASH-02 | User sees daily/weekly trend line chart | Recharts `LineChart`/`AreaChart` + date bucketing from `TimeEntry.date` field |
| DASH-03 | Admin sees team overview showing hours across all employees | Role-gated section using existing `CurrentUser.role`, `DataverseService.getTimeEntries()` without owner filter |
| DASH-04 | User sees billable vs non-billable split chart | Recharts `PieChart` + `useMemo` sum of `TimeEntry.isBillable` flag |
</phase_requirements>

---

## Summary

Phase 4 adds a `/dashboard` route that renders role-aware charts. Employees see three charts about their own time data (per-project breakdown, daily/weekly trend, billable split). Admins additionally see a team overview panel. All data already exists in Dataverse — no new tables or columns are required.

The standard, proven charting library for this React + TypeScript stack is **Recharts 3.x**. It is React-native (built on SVG + D3 submodules), ships its own TypeScript types, and is the correct choice over Chart.js or ECharts given the project is already in a React component tree. As of v3.8.0 (March 2025) it supports React 19 and TypeScript 5.x.

All chart data is derived client-side from `TimeEntry[]` arrays using `useMemo`. No new Dataverse queries are needed for employee charts — `useTimeEntries(userId)` already fetches the full entry set. The admin team-overview query requires fetching all entries without an owner filter, following the precedent set by `ApprovalPage` (Phase 3: direct `DataverseService` call in the page component for admin-specific queries).

**Primary recommendation:** Install Recharts 3.x. Build a `useDashboardData` hook that transforms `TimeEntry[]` into chart-ready series. Gate admin content with `currentUser.role === 'admin'`. Mock `ResizeObserver` in `test-setup.ts` so `ResponsiveContainer` renders correctly in jsdom.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| recharts | ^3.8.0 | All charts (pie, bar, line) | React-native SVG, own TS types, composable API, 3.x supports React 19 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none new) | — | Data aggregation | Use native `Array.reduce` + `useMemo` — no extra lib needed for this scale |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| recharts | chart.js + react-chartjs-2 | Canvas-based, heavier, requires wrapper lib — no advantage for React projects |
| recharts | victory | Larger bundle, less community adoption in 2025 |
| recharts | visx (Airbnb) | Low-level D3 primitives — excessive complexity for 4 standard chart types |

**Installation:**
```bash
npm install recharts
```

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── hooks/
│   └── useDashboardData.ts       # data transformation hook (new)
├── pages/
│   └── DashboardPage.tsx         # /dashboard route (new)
├── components/
│   ├── charts/
│   │   ├── HoursPerProjectChart.tsx   # DASH-01: pie or bar
│   │   ├── TrendChart.tsx             # DASH-02: line/area
│   │   ├── BillableSplitChart.tsx     # DASH-04: pie
│   │   └── TeamOverviewChart.tsx      # DASH-03: bar (admin only)
```

### Pattern 1: Role-Gated Dashboard Sections
**What:** DashboardPage reads `currentUser.role` and conditionally renders the admin panel below the employee charts.
**When to use:** All admin-specific UI in this phase.
**Example:**
```typescript
// useCurrentUser already available via AppShell context / hook
const { user } = useCurrentUser()

{user?.role === 'admin' && (
  <section>
    <h2>Team Overview</h2>
    <TeamOverviewChart />
  </section>
)}
```

### Pattern 2: useDashboardData — Centralised Aggregation
**What:** A single hook that accepts `entries: TimeEntry[]`, a `projects: Project[]` map, and a `period` filter, and returns all four chart datasets via `useMemo`.
**When to use:** Single source of truth for chart data; avoids duplicating reduce logic across four chart components.
```typescript
// Source: project pattern (see useTimeEntries.ts precedent)
interface DashboardData {
  hoursPerProject: Array<{ name: string; hours: number }>
  trend: Array<{ date: string; hours: number }>
  billableSplit: Array<{ name: string; value: number }>
}

export function useDashboardData(
  entries: TimeEntry[],
  projects: Project[],
  from: string,
  to: string,
): DashboardData {
  return useMemo(() => {
    const filtered = entries.filter(e => e.date >= from && e.date <= to)
    // ... reduce into three datasets
  }, [entries, projects, from, to])
}
```

### Pattern 3: Recharts ResponsiveContainer Wrapping
**What:** Every chart component wraps its Recharts chart in `<ResponsiveContainer width="100%" height={300}>`.
**When to use:** All charts — gives them fluid width.
**Example:**
```typescript
// Source: https://recharts.github.io/en-US/api/ResponsiveContainer
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'

<ResponsiveContainer width="100%" height={300}>
  <PieChart>
    <Pie data={data} dataKey="hours" nameKey="name" cx="50%" cy="50%" outerRadius={100}>
      {data.map((_, index) => (
        <Cell key={index} fill={COLORS[index % COLORS.length]} />
      ))}
    </Pie>
    <Tooltip />
    <Legend />
  </PieChart>
</ResponsiveContainer>
```

### Pattern 4: Period Selector (simple native HTML)
**What:** Two `<input type="date">` elements controlled by React state for `from` / `to`. No third-party date picker needed.
**When to use:** This project has no date picker library installed and the requirement is a "selected period" — native inputs are sufficient.
```typescript
const [from, setFrom] = useState(() => startOfMonth())
const [to, setTo] = useState(() => today())
```

### Pattern 5: Admin All-Entries Query (no owner filter)
**What:** Fetch all time entries without the `_ownerid_value eq userId` filter. Follow the Phase 3 ApprovalPage precedent: call DataverseService directly from the page, not through `useTimeEntries`.
**When to use:** Admin team-overview panel only.
```typescript
// Mirrors ApprovalPage.tsx precedent
const result = await DataverseService.getTimeEntries() // no filter arg
```

### Anti-Patterns to Avoid
- **Fixed pixel chart widths:** `<PieChart width={400}>` without ResponsiveContainer — breaks on narrow screens / Power Apps embedded iframes.
- **Aggregation inside render:** Doing `entries.reduce(...)` directly in JSX — always wrap in `useMemo` to avoid recalculation on every render.
- **Fetching in every chart component:** Each chart should receive pre-aggregated data as props, not call DataverseService independently.
- **Using `activeIndex` state prop (Recharts 3 breaking change):** Removed in Recharts 3.x — hover state is now managed internally; do not pass it.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Chart rendering | Custom SVG pie/bar/line | recharts components | Tooltip, legend, animation, a11y, responsive all built in |
| Chart responsiveness | `window.resize` listener + state | `ResponsiveContainer` | ResizeObserver-based, no memory leaks, debounce built in |
| Color palettes | Random hex string array | Declare const `COLORS = [...]` in chart file | Predictable, testable, easy to update |

**Key insight:** The data volume here (hundreds to low thousands of time entries) is trivially small — all aggregation can be done synchronously in `useMemo` with `Array.reduce`. No server-side aggregation OData queries, no virtual scrolling, no lazy loading needed.

---

## Common Pitfalls

### Pitfall 1: ResponsiveContainer renders nothing in jsdom tests
**What goes wrong:** `ResizeObserver` is not implemented in jsdom. Charts inside `ResponsiveContainer` render as empty because width/height remain `-1`.
**Why it happens:** ResponsiveContainer uses the `ResizeObserver` API to measure its parent, which is unavailable in jsdom.
**How to avoid:** Add a `ResizeObserver` stub to `src/test-setup.ts` (the existing setup file already used by vitest):
```typescript
// src/test-setup.ts (add to existing file)
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
```
Then in tests, supply explicit width/height on the `ResponsiveContainer` using `vi.mock` or by rendering chart components directly (bypassing `ResponsiveContainer`).
**Warning signs:** Test renders a chart component but `getByRole('img')` or text labels return empty.

### Pitfall 2: Recharts 3.x breaking change — no `activeIndex` prop on Bar/Pie
**What goes wrong:** Recharts 2.x code that passes `activeIndex` prop to `<Bar>` or `<Pie>` throws TS errors or silently does nothing in v3.
**Why it happens:** Recharts 3 rewrote state management — hover state is internal.
**How to avoid:** Do not manage `activeIndex` state manually. Use only `onMouseEnter`/`onMouseLeave` callbacks if custom highlighting is needed.

### Pitfall 3: Admin query forgetting to remove owner filter
**What goes wrong:** Admin sees only their own entries in team overview.
**Why it happens:** Copying `useTimeEntries` which always adds `_ownerid_value eq userId` filter.
**How to avoid:** Admin panel calls `DataverseService.getTimeEntries()` with no argument. Document this explicitly in the component.

### Pitfall 4: Date string comparison off-by-one (UTC vs local)
**What goes wrong:** Entries logged on the 1st of a month disappear from the period filter.
**Why it happens:** `TimeEntry.date` strings are compared as strings (`>=`, `<=`). If the stored date shifts to the previous day due to UTC serialisation, the filter excludes it.
**How to avoid:** Phase 3 already established the rule: use local date parts, not `toISOString()`. Follow the same `toDateString` utility pattern already in the project for building `from`/`to` strings.

### Pitfall 5: Empty data state not handled
**What goes wrong:** Recharts renders nothing but shows no feedback when `data=[]`.
**Why it happens:** Recharts silently renders an empty chart area.
**How to avoid:** Every chart component must guard: `if (data.length === 0) return <p>No data for selected period.</p>`.

---

## Code Examples

### PieChart — Hours per Project (DASH-01 / DASH-04)
```typescript
// Source: recharts.org API + project conventions
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6']

interface PieSlice { name: string; value: number }

interface Props { data: PieSlice[] }

export function HoursPerProjectChart({ data }: Props) {
  if (data.length === 0) return <p className="chart-empty">No entries for this period.</p>
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={(v: number) => `${v.toFixed(1)}h`} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}
```

### LineChart — Daily Trend (DASH-02)
```typescript
// Source: recharts.org API
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

interface TrendPoint { date: string; hours: number }
interface Props { data: TrendPoint[] }

export function TrendChart({ data }: Props) {
  if (data.length === 0) return <p className="chart-empty">No entries for this period.</p>
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis unit="h" />
        <Tooltip formatter={(v: number) => `${v.toFixed(1)}h`} />
        <Line type="monotone" dataKey="hours" stroke="#6366f1" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}
```

### BarChart — Team Overview (DASH-03, admin only)
```typescript
// Source: recharts.org API
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

interface TeamPoint { name: string; hours: number }
interface Props { data: TeamPoint[] }

export function TeamOverviewChart({ data }: Props) {
  if (data.length === 0) return <p className="chart-empty">No team data for this period.</p>
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis unit="h" />
        <Tooltip formatter={(v: number) => `${v.toFixed(1)}h`} />
        <Bar dataKey="hours" fill="#6366f1" />
      </BarChart>
    </ResponsiveContainer>
  )
}
```

### useDashboardData — Aggregation Hook Skeleton
```typescript
// Pure transformation — no Dataverse calls
import { useMemo } from 'react'
import type { TimeEntry } from '../types/DataverseTypes'

export function useDashboardData(entries: TimeEntry[], from: string, to: string) {
  return useMemo(() => {
    const filtered = entries.filter(e => e.date >= from && e.date <= to)

    // DASH-01: hours per project
    const projectMap = new Map<string, number>()
    filtered.forEach(e => {
      projectMap.set(e.projectId, (projectMap.get(e.projectId) ?? 0) + e.hours)
    })
    const hoursPerProject = [...projectMap.entries()].map(([id, hours]) => ({ id, hours }))

    // DASH-02: daily trend
    const dayMap = new Map<string, number>()
    filtered.forEach(e => {
      dayMap.set(e.date, (dayMap.get(e.date) ?? 0) + e.hours)
    })
    const trend = [...dayMap.entries()].sort(([a], [b]) => a.localeCompare(b))
      .map(([date, hours]) => ({ date, hours }))

    // DASH-04: billable split
    const billable = filtered.reduce((s, e) => s + (e.isBillable ? e.hours : 0), 0)
    const nonBillable = filtered.reduce((s, e) => s + (!e.isBillable ? e.hours : 0), 0)
    const billableSplit = [
      { name: 'Billable', value: billable },
      { name: 'Non-billable', value: nonBillable },
    ]

    return { hoursPerProject, trend, billableSplit }
  }, [entries, from, to])
}
```

### ResizeObserver Mock (test-setup.ts addition)
```typescript
// Source: community pattern, verified against Recharts issue #2268
// Add to src/test-setup.ts
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Recharts 2.x `activeIndex` prop on Bar/Pie | Removed — internal state only | Recharts 3.0 | Do not manage hover state externally |
| `ResponsiveContainer` ref as `ref.current.current` | `ref.current` directly | Recharts 3.0 | If refs needed, update access pattern |
| Manual `accessibilityLayer` prop | Enabled by default | Recharts 3.0 | Nothing to do — a11y comes free |
| `CategoricalChartState` internal state access | Removed | Recharts 3.0 | Don't rely on internal state props |

**Deprecated/outdated:**
- `alwaysShow` prop on Reference components: removed in Recharts 3.0, use CSS visibility instead.
- Recharts 2.x `<Customized>` receiving internal state props: no longer works — use new hooks API.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.x + React Testing Library 16.x |
| Config file | `vitest.config.ts` (existing) |
| Quick run command | `npm test` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DASH-01 | `useDashboardData` returns correct `hoursPerProject` aggregation | unit | `npm test -- src/hooks/__tests__/useDashboardData.test.ts` | ❌ Wave 0 |
| DASH-02 | `useDashboardData` returns correct `trend` sorted by date | unit | `npm test -- src/hooks/__tests__/useDashboardData.test.ts` | ❌ Wave 0 |
| DASH-03 | `DashboardPage` shows team overview section when role is admin, hides it for employee | unit | `npm test -- src/pages/__tests__/DashboardPage.test.tsx` | ❌ Wave 0 |
| DASH-04 | `useDashboardData` returns correct `billableSplit` values | unit | `npm test -- src/hooks/__tests__/useDashboardData.test.ts` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/hooks/__tests__/useDashboardData.test.ts` — covers DASH-01, DASH-02, DASH-04
- [ ] `src/pages/__tests__/DashboardPage.test.tsx` — covers DASH-03
- [ ] `ResizeObserver` stub added to `src/test-setup.ts` — required for Recharts in jsdom
- [ ] `recharts` installed: `npm install recharts`

---

## Open Questions

1. **Project name resolution in DASH-01**
   - What we know: `TimeEntry.projectId` holds the Dataverse GUID. Chart labels should show project names, not GUIDs.
   - What's unclear: `useDashboardData` receives `entries` but needs a project name lookup. `useProjects` returns `Project[]` already.
   - Recommendation: Pass `projects: Project[]` into `useDashboardData` and build a `Map<id, name>` inside the hook. If a project is not found (archived/deleted), fall back to the raw ID.

2. **Admin all-entries query scope**
   - What we know: `DataverseService.getTimeEntries()` with no filter fetches ALL entries. This could be hundreds or thousands of records.
   - What's unclear: Dataverse page size limit is 5000 rows by default; no OData `$top` or pagination is implemented.
   - Recommendation: For v1, fetch without pagination (acceptable for typical team sizes). Add a `$top=5000` guard if needed. Flag for v2 if performance becomes a concern.

3. **Period selector default**
   - What we know: The requirement says "selected period" without specifying a default.
   - What's unclear: Should default be current week, current month, or all time?
   - Recommendation: Default to current calendar month — common dashboard convention, spans enough data to make trend charts useful.

---

## Sources

### Primary (HIGH confidence)
- `https://recharts.github.io/en-US/api/ResponsiveContainer` — ResponsiveContainer props, confirmed working
- `https://github.com/recharts/recharts/wiki/3.0-migration-guide` — Recharts 3.0 breaking changes
- `https://github.com/recharts/recharts/releases` — v3.8.0 confirmed latest stable (March 2025)
- Project codebase: `src/services/DataverseService.ts`, `src/hooks/useTimeEntries.ts`, `src/types/DataverseTypes.ts` — confirmed existing data shapes and service patterns

### Secondary (MEDIUM confidence)
- WebSearch: Recharts vs Chart.js comparison — multiple sources agree Recharts is standard for React-native projects
- WebSearch: ResizeObserver mock pattern — verified against Recharts GitHub issue #2268 and community test patterns
- WebSearch: Recharts React 19 support — confirmed in v3.x releases per GitHub releases page

### Tertiary (LOW confidence)
- Recharts `react-is` peer dep override for React 19: mentioned in community issues but not verified against v3.8.0 specifically — test `npm install recharts` and check for peer dep warnings before assuming override is needed.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Recharts 3.x is well-established, latest release confirmed March 2025, React 19 compatible
- Architecture: HIGH — patterns mirror existing hooks/pages conventions already in codebase
- Pitfalls: HIGH — ResponsiveContainer/jsdom issue is a known, documented problem; Recharts 3 breaking changes confirmed from official migration guide
- Admin query pattern: HIGH — follows Phase 3 ApprovalPage precedent exactly

**Research date:** 2026-03-12
**Valid until:** 2026-06-12 (Recharts 3.x is stable; re-check if recharts major version bumps)

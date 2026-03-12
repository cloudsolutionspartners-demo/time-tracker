# Phase 3: Timesheets + Approval Workflow - Research

**Researched:** 2026-03-12
**Domain:** Timesheet grid UI, date-range aggregation, approval state machine, role-gated actions, Dataverse PATCH workflow
**Confidence:** HIGH (stack is proven; patterns are direct extensions of Phase 2 conventions)

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| TSHT-01 | User can view a weekly timesheet grid showing daily entries with totals | Date-bucketing pattern using `TimeEntry.date`; group by ISO week; `COLUMNS.timesheet` schema already in `dataverse.ts` |
| TSHT-02 | User can view a monthly timesheet grid with totals | Same date-bucketing, grouped by week within calendar month; reuse same `useTimesheets` hook with different view param |
| TSHT-03 | User can submit a timesheet for approval | Status state machine: Draft → Submitted; PATCH `cr_tt_status` on Timesheet row; lock covered time entries |
| TSHT-04 | Admin can approve a submitted timesheet | Status state machine: Submitted → Approved; role gate via `user.role === 'admin'`; PATCH Timesheet |
| TSHT-05 | Admin can reject a submitted timesheet with a reason | Status state machine: Submitted → Rejected; PATCH `cr_tt_status` + `cr_tt_rejectionreason`; employee reads reason from Timesheet row |
</phase_requirements>

---

## Summary

Phase 2 delivered everything this phase needs as a foundation: `DataverseService.ts` has generic PATCH/GET, the `Timesheet` type is already defined in `DataverseTypes.ts`, all column constants for Timesheets exist in `dataverse.ts`, and the role detection (`user.role`) is wired. Phase 3 adds two new things: (1) a UI layer for viewing and aggregating time entries in weekly/monthly grids, and (2) a simple four-state approval workflow (Draft / Submitted / Approved / Rejected) that gates editing and exposes admin actions.

The most important implementation detail is that a Timesheet row is a **header record** covering a date range (currently one week, identified by `weekStart`). It does not contain entries — `TimeEntry` rows remain the source of data; the Timesheet row only carries status and metadata. The weekly grid is built by querying `TimeEntry` rows for a date range and grouping them by `entry.date` in JavaScript — no new Dataverse columns are needed for the grid display itself. "Lock" on submission means: when `timesheet.status !== 'Draft'`, the edit/delete buttons on covered entries are hidden, and `useTimeEntries` should not accept mutations for those entries.

The monthly view is an aggregate of weekly views: group entries by ISO week number within the selected month, sum each week, and show a month total row. No separate Dataverse table is needed.

**Primary recommendation:** Build a `useTimesheets` hook (mirrors `useProjects`/`useTimeEntries` pattern), add `getTimesheets`/`createTimesheet`/`updateTimesheet` to `DataverseService`, create `TimesheetPage` with a view toggle (weekly / monthly), and a separate `ApprovalQueue` section visible only to admins showing all Submitted timesheets.

---

## Standard Stack

### Core (all already installed — no new npm installs needed)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | ^19.2.0 | UI, hooks, state | Already in use |
| TypeScript | ~5.9.3 | Type safety | Already in use |
| react-router-dom | ^7.13.1 | Navigation | Already in use |
| Vitest | ^4.0.18 | Unit tests | Already configured |
| @testing-library/react | ^16.3.2 | Component/hook tests | Already installed |

### No New Libraries Required

Phase 3 has no new npm dependencies:
- Grid layout: CSS Grid (already used in the project's design system) — sufficient for weekly/monthly table layout
- Date arithmetic: native `Date` object arithmetic — ISO week calculation is ~10 lines and well-understood
- Date formatting: `Intl.DateTimeFormat` — zero-cost, no library needed
- Status badges: extend existing `.badge-billable` CSS pattern — no UI library needed
- Approval forms: plain `<form>` + `useState` — same pattern as `ProjectForm`

### Alternatives Considered

| Instead of | Could Use | Why We Don't |
|------------|-----------|--------------|
| Native `Date` + ISO week math | `date-fns` or `dayjs` | No date library is installed; the calculations needed (ISO week, week range, day bucket) are ~30 lines total — adding a library is not justified for this scope |
| Plain CSS Grid for timesheet table | AG Grid, react-table | No data grid library is installed; the grid structure (7 columns for days + 1 total) is straightforward HTML table — no library needed |
| Inline approval UI | Modal dialog | Project pattern is inline form reveal (established by ProjectsPage); keep consistent — no dialog library needed |

**Installation:** None required.

---

## Architecture Patterns

### Recommended Project Structure After Phase 3

```
src/
├── config/
│   └── dataverse.ts          # Add timesheet columns (already has timesheet section)
├── types/
│   └── DataverseTypes.ts     # Timesheet type already defined — no changes
├── services/
│   └── DataverseService.ts   # Add getTimesheets, createTimesheet, updateTimesheet
├── hooks/
│   ├── useCurrentUser.ts     # Unchanged
│   ├── useProjects.ts        # Unchanged
│   ├── useTimeEntries.ts     # Unchanged (but page guards mutations based on timesheet status)
│   ├── useTimer.ts           # Unchanged
│   └── useTimesheets.ts      # NEW: timesheet CRUD + approval actions
├── components/
│   ├── AppShell.tsx          # Add /timesheets nav link
│   ├── WeeklyGrid.tsx        # NEW: weekly entry grid (7 days + row totals)
│   ├── MonthlyGrid.tsx       # NEW: monthly summary grid (weeks + month total)
│   └── ApprovalQueue.tsx     # NEW: admin view of submitted timesheets
├── pages/
│   ├── TimesheetPage.tsx     # NEW: weekly/monthly view toggle + submit action
│   └── ApprovalPage.tsx      # NEW: admin approval/rejection queue
└── utils/
    ├── formatters.ts         # Add formatDate, formatWeekRange helpers
    └── dateUtils.ts          # NEW: getWeekStart, getMonthWeeks, bucketByDay
```

### Pattern 1: Timesheet as Header Record (TSHT-01 / TSHT-02)

**What:** A `Timesheet` row is a lightweight header — it stores `weekStart`, `status`, `submittedBy`, `approvedBy`, `rejectionReason`, `ownerId`. The actual time data lives in `TimeEntry` rows. The grid is assembled in JavaScript by fetching all `TimeEntry` rows whose `date` falls within the timesheet's week range, then grouping by day.

**When to use:** Always — never try to store grid data in the Timesheet row itself.

```typescript
// src/utils/dateUtils.ts

/**
 * Returns the ISO Monday of the week containing the given date.
 * ISO week starts on Monday.
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay() // 0=Sun, 1=Mon, ..., 6=Sat
  const diff = day === 0 ? -6 : 1 - day // shift so Monday=0
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Returns YYYY-MM-DD string for a Date object.
 */
export function toDateString(date: Date): string {
  return date.toISOString().split('T')[0]
}

/**
 * Returns an array of 7 YYYY-MM-DD strings for the week starting at weekStart.
 */
export function getWeekDays(weekStart: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return toDateString(d)
  })
}

/**
 * Returns all Monday week-start dates within a calendar month (YYYY-MM format).
 */
export function getMonthWeeks(yearMonth: string): Date[] {
  const [year, month] = yearMonth.split('-').map(Number)
  const firstDay = new Date(year, month - 1, 1)
  const lastDay = new Date(year, month, 0)
  const weeks: Date[] = []
  let cursor = getWeekStart(firstDay)
  while (cursor <= lastDay) {
    weeks.push(new Date(cursor))
    cursor = new Date(cursor)
    cursor.setDate(cursor.getDate() + 7)
  }
  return weeks
}

/**
 * Groups time entries by their date string (YYYY-MM-DD).
 * Returns a Map<dateString, TimeEntry[]>.
 */
export function bucketByDay(entries: TimeEntry[]): Map<string, TimeEntry[]> {
  const map = new Map<string, TimeEntry[]>()
  for (const entry of entries) {
    const day = entry.date.split('T')[0]
    const bucket = map.get(day) ?? []
    bucket.push(entry)
    map.set(day, bucket)
  }
  return map
}
```

### Pattern 2: useTimesheets Hook

**What:** Follows the exact same pattern as `useProjects` and `useTimeEntries` — fetch, loading/error state, mutation callbacks. Encapsulates all Dataverse calls for Timesheets. Components never call `DataverseService` directly.

**When to use:** Every component that needs timesheet data or needs to trigger approval actions.

```typescript
// src/hooks/useTimesheets.ts

interface UseTimesheetsResult {
  timesheets: Timesheet[]
  loading: boolean
  error: string | null
  refresh: () => void
  submitTimesheet: (id: string) => Promise<void>
  approveTimesheet: (id: string) => Promise<void>
  rejectTimesheet: (id: string, reason: string) => Promise<void>
  getOrCreateDraft: (weekStart: string, ownerId: string) => Promise<Timesheet>
}
```

Key notes:
- `getOrCreateDraft` checks if a Draft Timesheet row exists for the given weekStart + owner; creates one if not. This is the "lazy create" pattern — Timesheets don't exist until the user first interacts with a week.
- `submitTimesheet` PATCH: `{ cr_tt_status: 'Submitted', cr_tt_submittedby: userId }`
- `approveTimesheet` PATCH: `{ cr_tt_status: 'Approved', cr_tt_approvedby: userId }`
- `rejectTimesheet` PATCH: `{ cr_tt_status: 'Rejected', cr_tt_rejectionreason: reason }`

### Pattern 3: Status State Machine (TSHT-03 / TSHT-04 / TSHT-05)

**What:** Timesheet status is a four-state machine. Transitions are enforced in the UI (not by Dataverse constraints — enforcement is app-side).

```
Draft ──submit──> Submitted ──approve──> Approved
                      │
                   reject
                      │
                      v
                  Rejected ──(employee edits entries, re-submit)──> Draft
```

**Transition rules:**
- `Draft`: employee can edit covered entries, can submit
- `Submitted`: employee cannot edit covered entries, cannot re-submit; admin can approve or reject
- `Approved`: immutable — no further transitions in v1
- `Rejected`: employee can see rejection reason; employee can re-submit (status reverts to Draft, or directly to Submitted — simpler: new submit PATCH)

**UI guard pattern:**
```typescript
// In WeeklyGrid: hide/disable edit+delete actions when timesheet is not Draft
const canEdit = timesheet?.status === 'Draft' || timesheet === null

// In TimesheetPage: show Submit button only for Draft
const canSubmit = timesheet?.status === 'Draft'

// In ApprovalQueue: show Approve/Reject only for Submitted timesheets
const canApproveOrReject = timesheet.status === 'Submitted'
```

### Pattern 4: DataverseService Extensions

**What:** Add three new methods for Timesheet CRUD that mirror the existing Project/TimeEntry patterns.

```typescript
// Additions to DataverseService.ts

async getTimesheets(filter?: string): Promise<ODataCollection<Timesheet>> {
  const selectCols = Object.values(COLUMNS.timesheet).join(',')
  const query = filter
    ? `${TABLES.timesheets}?$select=${selectCols}&$filter=${filter}`
    : `${TABLES.timesheets}?$select=${selectCols}`
  const raw = await request<{ value: Record<string, unknown>[] }>(query, { method: 'GET' })
  return { value: (raw?.value ?? []).map(mapDataverseToTimesheet) }
},

async createTimesheet(data: Omit<Timesheet, 'id' | 'createdOn'>): Promise<void> {
  await request<void>(TABLES.timesheets, {
    method: 'POST',
    body: JSON.stringify(mapTimesheetToDataverse(data)),
  })
},

async updateTimesheet(id: string, data: Partial<Timesheet>): Promise<void> {
  await request<void>(`${TABLES.timesheets}(${id})`, {
    method: 'PATCH',
    body: JSON.stringify(mapTimesheetToDataverse(data)),
    headers: { 'If-Match': '*' },
  })
},
```

**Mapper functions** follow the same `mapXToDataverse` / `mapDataverseToX` pattern established for Projects and TimeEntries. `mapDataverseToTimesheet` must handle the `cr_tt_timesheetsid` primary key field.

### Pattern 5: Weekly Grid Component Structure (TSHT-01)

**What:** `WeeklyGrid` receives a `weekStart` date, a `Timesheet | null`, an array of `TimeEntry[]` (pre-fetched, pre-filtered to the week), and project lookup data. It renders a 9-column table: Day name + date, one column per day (Mon–Sun), and a Total column. Rows represent projects that have entries in that week plus a Grand Total row at the bottom.

```typescript
interface WeeklyGridProps {
  weekStart: Date
  timesheet: Timesheet | null
  entries: TimeEntry[]       // all entries for this week, pre-filtered
  projects: Project[]        // for name lookup
  onSubmit?: () => void      // shows Submit button if timesheet is Draft
  onNavigate: (direction: 'prev' | 'next') => void
}
```

**Grid structure (TSHT-01 success criteria):**
- Header row: Mon/date, Tue/date, ..., Sun/date, Total
- Project rows: project name, hours per day, row total
- Daily total row: sum of all hours per day, weekly grand total
- If no entries for a day, show `—` or `0.00h`

### Pattern 6: Monthly Grid Component Structure (TSHT-02)

**What:** `MonthlyGrid` receives a year-month string and an array of weekly summary objects. It renders rows per week with week totals and a monthly grand total.

```typescript
interface MonthlyGridProps {
  yearMonth: string          // "2026-03" format
  entries: TimeEntry[]       // all entries for the entire month
  onNavigate: (direction: 'prev' | 'next') => void
}
```

**Grid structure (TSHT-02 success criteria):**
- Header row: Week Of, Mon, Tue, Wed, Thu, Fri, Sat, Sun, Week Total
- One row per week that falls in the month (partial weeks included)
- Month Total row at bottom

### Pattern 7: Admin Approval Queue (TSHT-04 / TSHT-05)

**What:** `ApprovalPage` (or a section of `TimesheetPage` gated by `user.role === 'admin'`) fetches all timesheets with `status eq 'Submitted'` and displays them in a list. Each row shows employee name, week covered, and Approve/Reject actions. Reject requires a text input for the reason before confirming.

```typescript
// OData filter for admin queue
const submittedFilter = `${COLUMNS.timesheet.status} eq 'Submitted'`

// Reject inline form pattern (same as ProjectForm inline reveal)
const [rejectingId, setRejectingId] = useState<string | null>(null)
const [rejectionReason, setRejectionReason] = useState('')
```

### Anti-Patterns to Avoid

- **Storing computed grid data in Dataverse:** Do not add new Dataverse columns for "daily hours". The grid is computed from `TimeEntry` rows in JavaScript — it is always fresh.
- **Calling DataverseService from components directly:** Same as Phases 1 and 2. All Dataverse access must go through `useTimesheets`. Components receive data and callbacks as props.
- **Allowing status transitions in the wrong direction:** Do not allow Approved → anything in v1. Explicitly guard against re-approving or re-rejecting already-final timesheets.
- **Fetching all entries for all users in useTimesheets:** Admin sees the approval queue (Submitted timesheets with owner info), but the entry-level grid always filters by `_ownerid_value` — even for admins viewing their own timesheets.
- **Forgetting the `import type` convention:** TypeScript `verbatimModuleSyntax` is enabled. Every type-only import must use `import type { ... }`.
- **Sending `undefined` to clear a nullable field:** Same pitfall documented in Phase 2 — always send `null`, not `undefined`, when clearing `rejectionReason` or `approvedBy`. Use `'rejectionReason' in data` guard in the mapper.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| ISO week start calculation | Complex date library integration | ~10-line `getWeekStart()` utility using `Date.getDay()` | Standard algorithm; no library justified for this scope |
| Status enforcement at data layer | Custom Dataverse business rules / Power Automate flows | App-level UI guards (`canEdit`, `canSubmit`, `canApproveOrReject`) | v1 scope; Power Automate adds deployment complexity not justified now |
| Employee name lookup in approval queue | Separate `systemusers` join | `Timesheet.ownerId` + display as "Employee {id}" or fetch name from existing `getCurrentUserWithRoles` pattern | Admin only needs to identify the employee; full name display requires one additional Dataverse query per timesheet |
| Optimistic status update | Local state mutation before Dataverse confirms | Re-fetch from Dataverse after PATCH | Established project pattern — Dataverse is source of truth |

**Key insight:** The timesheet grid is pure JavaScript computation over already-fetched `TimeEntry` data. There is no Dataverse query complexity for the grid display — only for the Timesheet header record (submit/approve/reject).

---

## Common Pitfalls

### Pitfall 1: Timesheet Row May Not Exist Yet

**What goes wrong:** `TimesheetPage` tries to read `timesheet.status` but the Timesheet row for the current week does not exist yet (employee has entries but has never submitted). The component crashes with a null-dereference.

**Why it happens:** Timesheet rows are lazily created. An employee can have time entries for a week without ever explicitly creating a Timesheet header record.

**How to avoid:** `useTimesheets.getOrCreateDraft(weekStart, userId)` checks for an existing Draft row with `$filter=cr_tt_weekstart eq '${weekStart}' and _ownerid_value eq ${userId}`; if none found, it creates one with `status: 'Draft'`. The component always receives a non-null `Timesheet` after this call.

**Warning signs:** Component renders with `timesheet === null` causing `cannot read property 'status' of null`.

### Pitfall 2: Week Boundary Misalignment

**What goes wrong:** `TimeEntry.date` values are in `YYYY-MM-DD` format. The `weekStart` stored in `Timesheet` is also `YYYY-MM-DD`. If one is UTC midnight and the other is local midnight, boundary comparisons fail for entries logged late on Sunday.

**Why it happens:** `new Date('2026-03-16').toISOString()` → `'2026-03-15T23:00:00.000Z'` in UTC+1 timezones. String comparison on `YYYY-MM-DD` can differ from `Date` object comparison.

**How to avoid:** Always compare dates as `YYYY-MM-DD` strings (never as `Date` objects) in the grid bucketing logic. `entry.date.split('T')[0]` normalizes any ISO string to the date part. `toDateString(date)` in `dateUtils.ts` produces consistent strings.

**Warning signs:** Entries for Sunday appear in the following week's grid, or Monday entries appear in the previous week.

### Pitfall 3: Admin Query Returns All Timesheets Including Own

**What goes wrong:** Admin user opens the approval queue. The query fetches all `Submitted` timesheets, including any the admin has submitted for their own time. Admin accidentally approves their own timesheet.

**Why it happens:** The approval queue filter `status eq 'Submitted'` has no ownership exclusion.

**How to avoid:** In `ApprovalQueue`, optionally filter out timesheets where `ownerId === user.id` (admin can't self-approve). This is a business rule — document it clearly in the component.

**Warning signs:** Admin sees their own name in the queue and can click Approve on their own timesheet.

### Pitfall 4: Covered Entry Lock Bypass via Direct URL

**What goes wrong:** Employee bookmarks the edit URL for a time entry. After submitting the timesheet, they navigate directly and can still edit the entry because the lock is only enforced in the UI of `TimeEntryPage`.

**Why it happens:** Dataverse does not enforce the lock — it's app-level UI only (v1 decision, per Don't Hand-Roll).

**How to avoid:** `TimeEntryPage` already reads `useTimeEntries` entries. Add a check in the edit/delete handlers: fetch the timesheet for the entry's week and check status before allowing the mutation. Document this as a known v1 limitation in code comments.

**Warning signs:** Test scenario: submit a timesheet, then navigate to `/time` — edit/delete buttons must be absent for covered entries.

### Pitfall 5: OData String Filter for Status Field

**What goes wrong:** `$filter=cr_tt_status eq Submitted` returns a 400 OData error.

**Why it happens:** String values in OData `$filter` must be single-quoted: `cr_tt_status eq 'Submitted'`.

**How to avoid:** Always single-quote string literals in OData filter expressions. Numeric and boolean values are unquoted; string values are `'quoted'`.

**Warning signs:** Dataverse returns 400 with "Invalid filter expression" or similar when fetching by status.

### Pitfall 6: getOrCreateDraft Race Condition in StrictMode

**What goes wrong:** React 19 StrictMode double-mounts effects. `getOrCreateDraft` fires twice concurrently. Both find no existing Draft row, both attempt to create one. Dataverse ends up with two Draft Timesheet rows for the same week + owner.

**Why it happens:** Same StrictMode double-mount issue documented in Phase 2 for `useTimer`.

**How to avoid:** Use the `cancelled` flag pattern in the `useEffect` that calls `getOrCreateDraft`. Only apply the result if `!cancelled`. The second execution cancels the first. Alternatively, after creating, immediately re-query to confirm only one row exists (the creation is idempotent if caught early). Adding a unique constraint in Dataverse (if possible) is the ideal fix but is a deployment concern.

**Warning signs:** Two Draft Timesheet rows appear for the same week in the approval queue.

---

## Code Examples

Verified patterns from project's established conventions:

### Dataverse PATCH for Status Transition

```typescript
// Source: DataverseService.patch() pattern established in Phase 1-2
// TSHT-03: Submit
await DataverseService.updateTimesheet(timesheetId, {
  status: 'Submitted',
  submittedBy: user.id,
})

// TSHT-04: Approve
await DataverseService.updateTimesheet(timesheetId, {
  status: 'Approved',
  approvedBy: user.id,
})

// TSHT-05: Reject
await DataverseService.updateTimesheet(timesheetId, {
  status: 'Rejected',
  rejectionReason: reason,
})
```

### mapTimesheetToDataverse + mapDataverseToTimesheet

```typescript
// Follows mapProjectToDataverse / mapDataverseToProject pattern exactly
function mapTimesheetToDataverse(data: Partial<Timesheet>): Record<string, unknown> {
  const mapped: Record<string, unknown> = {}
  if ('weekStart' in data && data.weekStart !== undefined) mapped[COLUMNS.timesheet.weekStart] = data.weekStart
  if ('status' in data && data.status !== undefined) mapped[COLUMNS.timesheet.status] = data.status
  if ('submittedBy' in data) mapped[COLUMNS.timesheet.submittedBy] = data.submittedBy ?? null
  if ('approvedBy' in data) mapped[COLUMNS.timesheet.approvedBy] = data.approvedBy ?? null
  if ('rejectionReason' in data) mapped[COLUMNS.timesheet.rejectionReason] = data.rejectionReason ?? null
  if ('ownerId' in data && data.ownerId !== undefined) mapped[COLUMNS.timesheet.ownerId] = data.ownerId
  return mapped
}

function mapDataverseToTimesheet(raw: Record<string, unknown>): Timesheet {
  return {
    id: raw['cr_tt_timesheetsid'] as string ?? raw['id'] as string,
    weekStart: raw[COLUMNS.timesheet.weekStart] as string,
    status: raw[COLUMNS.timesheet.status] as Timesheet['status'] ?? 'Draft',
    submittedBy: raw[COLUMNS.timesheet.submittedBy] as string | null ?? null,
    approvedBy: raw[COLUMNS.timesheet.approvedBy] as string | null ?? null,
    rejectionReason: raw[COLUMNS.timesheet.rejectionReason] as string | null ?? null,
    ownerId: raw[COLUMNS.timesheet.ownerId] as string,
    createdOn: raw['createdon'] as string ?? '',
  }
}
```

### Weekly Grid Date Bucketing

```typescript
// src/utils/dateUtils.ts — bucketByDay usage in WeeklyGrid
const days = getWeekDays(weekStart)           // ['2026-03-09', ..., '2026-03-15']
const buckets = bucketByDay(entries)           // Map<date, TimeEntry[]>
const dailyTotals = days.map((day) =>
  (buckets.get(day) ?? []).reduce((sum, e) => sum + e.hours, 0)
)
const weekTotal = dailyTotals.reduce((a, b) => a + b, 0)
```

### Role-Gated Render Pattern

```typescript
// In TimesheetPage — show submit button only for Draft
{timesheet?.status === 'Draft' && (
  <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>
    Submit for Approval
  </button>
)}

// In ApprovalQueue — admin only
{user.role === 'admin' && (
  <ApprovalQueue timesheets={submittedTimesheets} onApprove={...} onReject={...} />
)}

// Show rejection reason to employee
{timesheet?.status === 'Rejected' && timesheet.rejectionReason && (
  <p className="rejection-reason">
    Rejected: {timesheet.rejectionReason}
  </p>
)}
```

### OData Filter for Admin Approval Queue

```typescript
// Single-quoted string values in OData $filter
const submittedFilter = `${COLUMNS.timesheet.status} eq 'Submitted'`

// Employee's own timesheets
const myTimesheetsFilter = `_ownerid_value eq ${userId}`

// Specific week for getOrCreateDraft
const weekFilter = `${COLUMNS.timesheet.weekStart} eq '${weekStart}' and _ownerid_value eq ${userId}`
```

### import type Convention (verbatimModuleSyntax)

```typescript
// CRITICAL: verbatimModuleSyntax is enabled — all type imports MUST use import type
import type { Timesheet, TimeEntry, CurrentUser, Project } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'
import { COLUMNS, TABLES } from '../config/dataverse'
```

---

## State of the Art

| Old Approach | Current Approach | Impact on Phase 3 |
|--------------|------------------|-------------------|
| Date libraries for week math | Native `Date` + utility functions | No new library — write `dateUtils.ts` |
| BrowserRouter | HashRouter (already set) | No change |
| Direct DataverseService calls in components | All calls through hooks | `useTimesheets` follows same hook pattern |
| `import` for types | `import type` (verbatimModuleSyntax) | Every new file must follow this |

**Deprecated/outdated:**
- Nothing deprecated from Phase 2 — all established patterns carry forward unchanged.

---

## Open Questions

1. **Timesheet `weekStart` column type in Dataverse**
   - What we know: `COLUMNS.timesheet.weekStart` maps to `cr_tt_weekstart`. The column type in Dataverse is not confirmed in code — it was planned as "Date Only" in Phase 1 schema design.
   - What's unclear: Whether sending `YYYY-MM-DD` for a Date Only column works in OData `$filter` (e.g., `cr_tt_weekstart eq '2026-03-09'`) or if a different format is needed.
   - Recommendation: Test the filter against live Dataverse in the first plan. If the Date Only comparison fails, try `cast(cr_tt_weekstart, Edm.Date) eq 2026-03-09` (no quotes, OData date literal). The planner should add a verification step.

2. **Timesheet `cr_tt_timesheetsid` primary key column name**
   - What we know: The pattern from Phase 2 is `cr_tt_projectsid` for Projects and `cr_tt_timeentriesid` for TimeEntries (naming convention: `cr_tt_<tablename>id`). By this convention, the Timesheet primary key should be `cr_tt_timesheetsid`.
   - What's unclear: Whether the actual Dataverse table was created with this exact schema name.
   - Recommendation: Verify the actual PK column name in the maker portal before writing `mapDataverseToTimesheet`. The fallback `raw['id']` in the mapper provides a safety net.

3. **Employee name in admin approval queue**
   - What we know: `Timesheet.ownerId` is a GUID. The approval queue needs to show the employee's name. `DataverseService.getCurrentUserWithRoles(userId)` fetches name but is designed for one user at a time.
   - What's unclear: The most efficient way to display employee names for multiple timesheets without N+1 queries.
   - Recommendation: For v1, fetch names lazily when the admin expands a row, or display `ownerId` as-is and add a "Fetch all names on load" option. Alternatively, add a `getSystemUsers(ids: string[])` method that uses OData `$filter=systemuserid in (guid1, guid2)` for a batch query. The planner should pick the simplest option.

4. **Re-submission flow after Rejection (TSHT-05)**
   - What we know: Success Criteria 4 says "employee can see the reason" — it does not explicitly say the employee can re-submit. But TSHT-03 says "preventing further edits to covered entries" only applies to Submitted state, implying Rejected entries can be edited and re-submitted.
   - What's unclear: Whether re-submission after rejection should: (a) allow editing entries then re-submitting the same Timesheet row (status: Rejected → Submitted), or (b) require creating a new Timesheet row.
   - Recommendation: Simplest path: allow re-submission of the same row (PATCH status back to Submitted). This means the state machine allows Rejected → Submitted. If business rules need a full audit trail, that is a v2 concern.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest ^4.0.18 + @testing-library/react ^16.3.2 |
| Config file | `vitest.config.ts` (project root) — environment: jsdom, globals: true, setupFiles: src/test-setup.ts |
| Quick run command | `npm test` (runs `vitest run`) |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TSHT-01 | `dateUtils.getWeekDays()` returns 7 YYYY-MM-DD strings starting on Monday; `bucketByDay()` groups entries correctly | unit | `npm test -- dateUtils` | Wave 0 |
| TSHT-01 | `WeeklyGrid` renders 7 day columns, shows daily totals, shows weekly grand total | unit (RTL render) | `npm test -- WeeklyGrid` | Wave 0 |
| TSHT-02 | `dateUtils.getMonthWeeks()` returns correct week-start dates for a given month | unit | `npm test -- dateUtils` | Wave 0 |
| TSHT-02 | `MonthlyGrid` renders one row per week with week totals and a month total row | unit (RTL render) | `npm test -- MonthlyGrid` | Wave 0 |
| TSHT-03 | `useTimesheets.submitTimesheet()` calls `DataverseService.updateTimesheet` with `{ status: 'Submitted', submittedBy: userId }` | unit (mocked) | `npm test -- useTimesheets` | Wave 0 |
| TSHT-03 | After submit, covered entries are not editable (UI guard: `canEdit === false`) | unit (RTL render) | `npm test -- TimesheetPage` | Wave 0 |
| TSHT-04 | `useTimesheets.approveTimesheet()` calls `updateTimesheet` with `{ status: 'Approved', approvedBy: userId }` | unit (mocked) | `npm test -- useTimesheets` | Wave 0 |
| TSHT-05 | `useTimesheets.rejectTimesheet()` calls `updateTimesheet` with `{ status: 'Rejected', rejectionReason: reason }` | unit (mocked) | `npm test -- useTimesheets` | Wave 0 |
| TSHT-05 | `ApprovalQueue` shows rejection reason input; submit calls `rejectTimesheet` with entered reason | unit (RTL render) | `npm test -- ApprovalQueue` | Wave 0 |

### Sampling Rate

- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/utils/dateUtils.ts` — `getWeekStart`, `getWeekDays`, `getMonthWeeks`, `bucketByDay` (covers TSHT-01, TSHT-02)
- [ ] `src/utils/__tests__/dateUtils.test.ts` — unit tests for all date utilities (covers TSHT-01, TSHT-02)
- [ ] `src/hooks/__tests__/useTimesheets.test.ts` — covers TSHT-03, TSHT-04, TSHT-05 with mocked DataverseService
- [ ] `src/components/__tests__/WeeklyGrid.test.tsx` — RTL render test for TSHT-01
- [ ] `src/components/__tests__/MonthlyGrid.test.tsx` — RTL render test for TSHT-02
- [ ] `src/components/__tests__/ApprovalQueue.test.tsx` — RTL render test for TSHT-05

*(Existing test infrastructure — vitest.config.ts, jsdom, @testing-library/react, test-setup.ts — is fully in place. No framework install needed.)*

---

## Sources

### Primary (HIGH confidence)

- Existing codebase — `src/services/DataverseService.ts`, `src/types/DataverseTypes.ts`, `src/config/dataverse.ts` — Phase 1–2 implementation is the authoritative source for all extension patterns
- `src/types/DataverseTypes.ts` lines 26–35 — `Timesheet` interface already defined with all needed fields
- `src/config/dataverse.ts` lines 29–36 — `COLUMNS.timesheet` already defines all column constants
- Phase 2 RESEARCH.md — OData filter patterns, hook patterns, mapper patterns, null-clearing PATCH behavior
- [Dataverse Web API Query Data](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query-data-web-api) — OData filter syntax, string value quoting, $filter operators

### Secondary (MEDIUM confidence)

- ISO week start calculation (`getWeekStart` using `Date.getDay()`) — well-known algorithm; implementation verified against multiple reference sources
- OData string literal quoting in `$filter` — single quotes required per OData 4.0 spec; confirmed pattern for Dataverse in Phase 2 research

### Tertiary (LOW confidence)

- OData `$filter` syntax for Date Only columns (`eq 'YYYY-MM-DD'`) — expected to work based on OData spec; needs runtime verification against actual Dataverse environment
- Batch `$filter=systemuserid in (...)` for employee name lookup — documented OData pattern but not verified against this specific Dataverse instance

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new libraries; all stack components proven in Phases 1 and 2
- Architecture (hook pattern, mapper pattern): HIGH — direct extension of proven Phase 2 patterns
- Timesheet state machine: HIGH — simple four-state machine, straightforward to implement
- Date bucketing utilities: HIGH — pure JavaScript, no external dependencies
- OData filter for Date Only columns: MEDIUM — standard OData; needs runtime verification
- Employee name batch query: LOW — needs runtime verification

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable stack; Dataverse API conventions are stable)

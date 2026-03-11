# Architecture Patterns

**Domain:** Time tracking SPA — React + TypeScript + Vite, backed by Dataverse Web API
**Researched:** 2026-03-12
**Confidence:** HIGH (Microsoft official docs + verified OData v4 patterns)

---

## Recommended Architecture

A layered React SPA with a strict service boundary. UI components never call fetch() directly. All Dataverse I/O routes through `DataverseService`, which holds the base URL and composes OData-compliant requests. Custom hooks own state and orchestrate service calls. Pages compose hooks and components.

```
┌─────────────────────────────────────────────────────┐
│  Power Apps Platform (auth, hosting, routing)        │
│  ┌───────────────────────────────────────────────┐  │
│  │  React SPA (dist/ deployed via pac code push) │  │
│  │                                               │  │
│  │  Pages / Views                                │  │
│  │    TimerPage  TimesheetPage  DashboardPage     │  │
│  │    ProjectsPage  ApprovalsPage                 │  │
│  │         │                                     │  │
│  │  Custom Hooks (state + side effects)           │  │
│  │    useTimer  useTimeEntries  useTimesheets     │  │
│  │    useProjects  useDashboard  useCurrentUser   │  │
│  │         │                                     │  │
│  │  DataverseService (single fetch boundary)     │  │
│  │         │                                     │  │
│  └─────────┼─────────────────────────────────────┘  │
│            │ fetch() + OData v4                      │
│  ┌─────────▼─────────────────────────────────────┐  │
│  │  Dataverse Web API  /api/data/v9.2/            │  │
│  │    cr_projects  cr_timeentries  cr_timesheets  │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `src/services/DataverseService.ts` | All HTTP I/O. Composes OData URLs, sets required headers, serializes/deserializes JSON, throws typed errors | Dataverse Web API only |
| `src/hooks/useCurrentUser.ts` | Fetch and cache current user from `systemusers(WhoAmI)`, derive role (employee/admin) | DataverseService |
| `src/hooks/useTimer.ts` | Start/stop/pause timer state. On mount: check for active timer in Dataverse. Timer value derived from stored `starttime` + elapsed | DataverseService, local state |
| `src/hooks/useTimeEntries.ts` | CRUD for time entries scoped to current user. Filter by date range | DataverseService |
| `src/hooks/useTimesheets.ts` | Weekly/monthly aggregation, submit/approve/reject workflow | DataverseService |
| `src/hooks/useProjects.ts` | Project CRUD, archive flag | DataverseService |
| `src/hooks/useDashboard.ts` | Aggregate queries: time per project, daily/weekly trends, team overview (admin) | DataverseService |
| `src/components/Timer/` | Start/stop/pause UI, displays elapsed time. Reads from useTimer | useTimer hook |
| `src/components/TimeEntry/` | Manual entry form (project, date, hours, description, billable flag) | useTimeEntries hook |
| `src/components/Timesheet/` | Weekly + monthly grid. Inline editing of entries | useTimesheets, useTimeEntries hooks |
| `src/components/Dashboard/` | Charts: pie/bar/line. Billable split. Admin team view | useDashboard hook |
| `src/components/Projects/` | Project list, create/edit/archive forms | useProjects hook |
| `src/components/Approvals/` | Admin-only: list submitted timesheets, approve/reject actions | useTimesheets hook |
| `src/components/Export/` | CSV / PDF / Excel export triggers. Transforms data to file blobs | useTimesheets, useTimeEntries hooks |
| `src/pages/` | Route-level containers. Compose hooks + components, handle page-level loading/error states | All hooks |
| `src/types/` | Shared TypeScript interfaces: `TimeEntry`, `Project`, `Timesheet`, `User` | Used across all layers |
| `src/utils/` | Pure functions: date formatting, duration calc, CSV/XLSX serialization | Components, export logic |

---

## Data Flow

### Read path (standard query)

```
Page mounts
  → hook calls DataverseService.getTimeEntries(userId, dateRange)
    → fetch GET /api/data/v9.2/cr_timeentries?$filter=...&$select=...&$orderby=...
      → Dataverse returns JSON { value: [...] }
    → DataverseService maps OData response → typed array
  → hook sets state, exposes { data, loading, error }
    → component renders
```

### Write path (create/update)

```
User submits form
  → component calls hook action (e.g. createTimeEntry(entry))
    → hook calls DataverseService.createTimeEntry(entry)
      → fetch POST /api/data/v9.2/cr_timeentries  { body: JSON }
        → Dataverse returns 204 No Content + OData-EntityId header
      → DataverseService returns new record ID
    → hook re-fetches or optimistically updates local state
      → component re-renders with new data
```

### Timer persist-on-close flow

```
User clicks Start
  → useTimer creates a time entry in Dataverse with status=active, starttime=now
    → Dataverse stores the active entry

Browser closes / user navigates away
  → Nothing special needed — start time is persisted

User returns to app
  → useTimer.onMount queries Dataverse for active time entry (status=active, ownerid=currentUser)
    → If found: resume timer display from (now - starttime) + previousDuration
    → If not found: timer is idle

User clicks Stop
  → useTimer calculates totalDuration, updates entry in Dataverse (status=complete, duration=X)
```

### Role-based access flow

```
App mounts
  → useCurrentUser calls DataverseService.getCurrentUser()
    → fetch GET /api/data/v9.2/WhoAmI  → returns { UserId }
    → fetch GET /api/data/v9.2/systemusers({UserId})?$select=cr_role
  → stores role in context (React Context or top-level state)
    → admin-only routes/components render conditionally
```

---

## How a React SPA Connects to Dataverse Web API

**Confidence:** HIGH — from official Microsoft docs (verified 2026-01-09 / 2026-03-09)

### Inside Power Apps (this project's deployment context)

When deployed as a Power Apps Code App (`pac code push`), the app runs in an authenticated Power Apps session. The user is already signed in. The browser session has Power Apps cookies / implicit auth. Within this context, fetch() calls to the same Dataverse environment's `/api/data/v9.2/` endpoint succeed without an explicit `Authorization` header — the browser sends the session credential automatically.

This means: **no MSAL, no token acquisition code needed.** The `DataverseService` does not need to manage tokens.

**Base URL construction:**

```typescript
// The org URL is available from the Power Apps runtime context,
// or can be hardcoded per deployment environment.
// Pattern: https://{orgname}.api.{region}.dynamics.com
const BASE_URL = `${window.location.origin}/api/data/v9.2`;
// OR inject at build time via Vite env vars:
// VITE_DATAVERSE_URL=https://contoso.api.crm.dynamics.com
const BASE_URL = `${import.meta.env.VITE_DATAVERSE_URL}/api/data/v9.2`;
```

**Required headers for every request:**

```typescript
const REQUIRED_HEADERS = {
  'Accept': 'application/json',
  'Content-Type': 'application/json',
  'OData-MaxVersion': '4.0',
  'OData-Version': '4.0',
  'If-None-Match': 'null',
};
```

**Standard GET query shape:**

```typescript
// Get current user's time entries for a week
GET /api/data/v9.2/cr_timeentries
  ?$select=cr_date,cr_hours,cr_description,cr_billable,_cr_projectid_value
  &$filter=_ownerid_value eq {userId} and cr_date ge {startDate} and cr_date le {endDate}
  &$orderby=cr_date asc
  &$expand=cr_projectid($select=cr_name)
```

**Create:**

```typescript
POST /api/data/v9.2/cr_timeentries
Body: { cr_date: "2026-03-12", cr_hours: 2.5, cr_billable: true, "cr_projectid@odata.bind": "/cr_projects({projectId})" }
// Returns 204 No Content + OData-EntityId header with new record URL
```

**Update:**

```typescript
PATCH /api/data/v9.2/cr_timeentries({id})
If-Match: *
Body: { cr_hours: 3.0 }
// Returns 204 No Content
```

**Delete:**

```typescript
DELETE /api/data/v9.2/cr_timeentries({id})
// Returns 204 No Content
```

---

## DataverseService Pattern

The service is a plain TypeScript module (not a class, not a singleton — just exported async functions sharing a configured `baseUrl`):

```typescript
// src/services/DataverseService.ts

const BASE_URL = `${import.meta.env.VITE_DATAVERSE_URL ?? ''}/api/data/v9.2`;

const defaultHeaders = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  'OData-MaxVersion': '4.0',
  'OData-Version': '4.0',
  'If-None-Match': 'null',
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...defaultHeaders, ...options?.headers },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new DataverseError(response.status, error?.error?.message ?? response.statusText);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export async function getCurrentUser(): Promise<{ UserId: string }> {
  return request('/WhoAmI');
}

export async function getTimeEntries(filter: string): Promise<{ value: TimeEntry[] }> {
  return request(`/cr_timeentries?${filter}`);
}

// ... createTimeEntry, updateTimeEntry, deleteTimeEntry, etc.
```

---

## Patterns to Follow

### Pattern 1: Hook-Owned State, Service-Owned I/O

Every Dataverse entity type gets exactly one hook. The hook owns loading/error state. Components never hold async state — they receive data from hooks.

```typescript
// hooks/useTimeEntries.ts
export function useTimeEntries(userId: string, dateRange: DateRange) {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    DataverseService.getTimeEntries(buildFilter(userId, dateRange))
      .then(res => setEntries(res.value))
      .catch(setError)
      .finally(() => setLoading(false));
  }, [userId, dateRange]);

  const create = async (entry: NewTimeEntry) => { /* ... */ };
  const update = async (id: string, changes: Partial<TimeEntry>) => { /* ... */ };
  const remove = async (id: string) => { /* ... */ };

  return { entries, loading, error, create, update, remove };
}
```

### Pattern 2: OData Filter Builder

Build OData filter strings in typed utility functions, not inline in hooks:

```typescript
// utils/odata.ts
export function buildTimeEntryFilter(userId: string, from: Date, to: Date): string {
  const params = new URLSearchParams({
    '$select': 'cr_date,cr_hours,cr_description,cr_billable,_cr_projectid_value',
    '$filter': `_ownerid_value eq ${userId} and cr_date ge ${from.toISOString()} and cr_date le ${to.toISOString()}`,
    '$orderby': 'cr_date asc',
    '$expand': 'cr_projectid($select=cr_name)',
  });
  return params.toString();
}
```

### Pattern 3: Role Context at App Root

Fetch current user and role once at app mount. Store in React Context. Admin-gated components read from context — no prop drilling.

```typescript
// context/UserContext.tsx
export const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }) {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => { DataverseService.getCurrentUser().then(setUser); }, []);
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
```

### Pattern 4: Timer as Derived State

Never store elapsed seconds in component state and increment with setInterval. Instead, store only `startTime` (from Dataverse) and `isRunning`. Compute elapsed in the render cycle:

```typescript
const elapsed = isRunning ? Date.now() - startTime.getTime() + previousDuration : previousDuration;
```

This survives React re-renders and requires only a lightweight setInterval for display refresh.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: fetch() in Components

**What:** `useEffect(() => fetch('/api/data/v9.2/...'), [])` directly inside a component.
**Why bad:** Untestable, no error boundary, no reuse, breaks the service boundary contract.
**Instead:** All fetch calls in DataverseService. Components receive data from hooks.

### Anti-Pattern 2: Storing Elapsed Time in Dataverse on Every Tick

**What:** PATCH the time entry with current duration every second while timer runs.
**Why bad:** Excessive API writes, service protection limits (429 errors), poor UX on flaky connections.
**Instead:** Store only `starttime` on Start. Calculate `duration = stoptime - starttime` on Stop/Pause. Write once on stop or pause.

### Anti-Pattern 3: Hard-Coding the Dataverse Base URL

**What:** `const BASE_URL = 'https://contoso.api.crm.dynamics.com/api/data/v9.2'` in source.
**Why bad:** Breaks when deployed to different environments. Commits org-specific config.
**Instead:** Use `import.meta.env.VITE_DATAVERSE_URL` (injected via `.env` per environment), or derive from `window.location.origin` when running inside Power Apps.

### Anti-Pattern 4: $expand Without $select

**What:** `$expand=cr_projectid` without specifying which columns.
**Why bad:** Returns all columns of the expanded entity, bloating response payload.
**Instead:** Always `$expand=cr_projectid($select=cr_name,cr_projectid)`.

### Anti-Pattern 5: Skipping Pagination

**What:** Assuming `GET /cr_timeentries` returns all records.
**Why bad:** Dataverse returns max 5,000 rows by default. For teams with years of data, this silently truncates results.
**Instead:** Use `Prefer: odata.maxpagesize=250` and follow `@odata.nextLink` for multi-page queries.

---

## Dataverse Table Design (Recommended)

Custom tables use `cr_` prefix (publisher prefix). All table names are plural logical names.

| Table (logical name) | Purpose | Key Columns |
|---------------------|---------|-------------|
| `cr_projects` | Project definitions | `cr_name`, `cr_description`, `cr_isarchived`, `cr_ownerid` |
| `cr_timeentries` | Individual time records | `cr_date`, `cr_hours`, `cr_description`, `cr_billable`, `cr_status` (active/complete), `cr_starttime`, `cr_projectid` (lookup → cr_projects), `cr_timesheetid` (lookup → cr_timesheets), `ownerid` (system user) |
| `cr_timesheets` | Weekly/monthly groupings | `cr_period_start`, `cr_period_end`, `cr_status` (draft/submitted/approved/rejected), `cr_ownerid`, `cr_approverid`, `cr_rejection_reason` |

Relationships:
- `cr_timeentries` N:1 `cr_projects` (which project)
- `cr_timeentries` N:1 `cr_timesheets` (which timesheet period)
- `cr_timeentries` N:1 `systemusers` (who owns it — standard `ownerid`)
- `cr_timesheets` N:1 `systemusers` (employee who submitted)
- `cr_timesheets` N:1 `systemusers` (admin who approved/rejected — separate lookup column)

---

## Suggested Build Order

Dependencies determine order. Items that nothing else depends on come first.

```
1. Dataverse tables (cr_projects, cr_timeentries, cr_timesheets)
   ↓ Required before any API calls work

2. DataverseService.ts skeleton + types/
   ↓ All hooks depend on this

3. useCurrentUser + UserContext
   ↓ Role-gated components depend on this

4. useProjects + Projects CRUD UI
   ↓ Time entry form requires project list (the dropdown)

5. useTimer + Timer component
   ↓ Core value. Independent of timesheets.

6. useTimeEntries + manual TimeEntry form
   ↓ Timesheets aggregate time entries

7. useTimesheets + weekly/monthly Timesheet grid
   ↓ Submit workflow requires timesheet records to exist

8. Approval workflow (admin side of timesheets)
   ↓ Dashboard needs approved/submitted data to be meaningful

9. useDashboard + Dashboard charts
   ↓ Export needs chart data and timesheet queries

10. Export (CSV, PDF, Excel)
    ↓ Nothing depends on export
```

**Rationale:**
- Tables first — no UI can be built without a schema
- DataverseService before hooks — hooks are worthless without I/O
- UserContext early — prevents admin UI from flashing for non-admins
- Projects before time entries — time entry form has a project dropdown
- Timer before timesheets — timer creates entries; timesheets aggregate them
- Dashboard late — it reads existing data; adding it early produces empty charts
- Export last — it is additive and touches no core state

---

## Scalability Considerations

| Concern | At 10 users | At 100 users | At 1,000+ users |
|---------|------------|--------------|-----------------|
| Query performance | No issue | Add `$select` on all queries (never select *) | Add FetchXML for complex dashboard aggregations; OData $apply has limits |
| Timer concurrency | No issue | No issue | Timer state is per-user, no contention |
| Dataverse API limits | No issue | Monitor 429s, add retry with backoff | Service protection limits apply per user per 5-min window; batch requests help |
| Timesheet approval load | No issue | Admin queries all submitted timesheets — add `$filter` by status | Admin dashboard paginates; consider server-side views |
| Export size | No issue | No issue | Very large date ranges → stream CSV rather than build in memory |

---

## Sources

- Microsoft Docs: Dataverse Web API Overview — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/overview (updated 2026-01-09, HIGH confidence)
- Microsoft Docs: Compose HTTP Requests and Handle Errors — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/compose-http-requests-handle-errors (updated 2026-03-09, HIGH confidence)
- Microsoft Docs: Web API Basic Operations Sample — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/web-api-basic-operations-sample (updated 2026-01-27, HIGH confidence)
- Microsoft Docs: OData Query Overview — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/overview (updated 2026-01-09, HIGH confidence)
- Microsoft Docs: Quickstart SPA with JavaScript — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/quick-start-js-spa (updated 2025-03-22, HIGH confidence)
- Project context: `.planning/PROJECT.md` — greenfield Vite React app, `pac code push`, Power Apps handles auth

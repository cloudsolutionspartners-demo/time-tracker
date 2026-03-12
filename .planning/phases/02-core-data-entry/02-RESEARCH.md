# Phase 2: Core Data Entry - Research

**Researched:** 2026-03-12
**Domain:** React form patterns, Dataverse CRUD via raw fetch, interval-based timer with persistence, project/time-entry state management
**Confidence:** HIGH (stack is already established and proven in Phase 1; patterns are direct extensions of existing code)

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PROJ-01 | User can create a new project with name, description, and billable status | Form pattern + `DataverseService.createProject()` already implemented |
| PROJ-02 | User can edit an existing project | `DataverseService.updateProject()` already implemented; edit form pattern documented |
| PROJ-03 | User can archive a project (hidden from active list, entries preserved) | `isArchived` flag in schema; OData `$filter` pattern to exclude archived records |
| PROJ-04 | User can select from active projects when logging time | Filtered project list passed as prop to select input; same filter as PROJ-03 |
| TIME-01 | User can start/stop a timer that tracks elapsed time in real-time | `setInterval` + `Date.now()` elapsed calculation; `timerStart` persisted to Dataverse |
| TIME-02 | Timer persists across browser close — app resumes from stored start time | `timerStart` column in `TimeEntry`; on mount: query open entry and resume if `timerStart` is set |
| TIME-03 | User can create a manual time entry (project, date, hours, description, billable flag) | Form pattern + `DataverseService.createTimeEntry()` already implemented |
| TIME-04 | User can edit their own time entries | `DataverseService.updateTimeEntry()` already implemented; ownership filter via `ownerId` |
| TIME-05 | User can delete their own time entries | `DataverseService.deleteTimeEntry()` already implemented |
| TIME-06 | Each time entry has a billable/non-billable flag | `isBillable` in `TimeEntry` type and `COLUMNS.timeEntry.isBillable` in config — already wired |
</phase_requirements>

---

## Summary

Phase 1 delivered all the plumbing this phase needs: `DataverseService.ts` exports typed CRUD for both Projects and TimeEntries, `DataverseTypes.ts` defines the correct shapes, `TABLES` and `COLUMNS` constants centralize all prefixed names, and the Vitest + jsdom test infrastructure is running. Phase 2 is entirely a UI and custom-hook layer built on top of those foundations — no new service methods are required; a few targeted additions (active-project filter, open-timer query) extend the existing service.

The most technically nuanced requirement is the persistent timer (TIME-01 / TIME-02). The approach decided in Phase 1 is: store `timerStart` (ISO datetime) in the Dataverse `TimeEntry` row when the timer starts, and derive elapsed seconds from `Date.now() - new Date(timerStart).getTime()` each tick. On app mount, `useTimer` queries for any `TimeEntry` row owned by the current user where `timerStart` is not null — if found, it resumes the interval from that stored start time. This means a "running" entry is a partially-populated `TimeEntry` row (no `hours` yet) that gets updated on Stop.

For UI components the project uses plain React + TypeScript with no external UI component library (none is installed, and CLAUDE.md has no mention of one). Forms should be uncontrolled (native `<form>`) or controlled with `useState`. Since vitest + jsdom + React Testing Library is already installed, all new hooks and form components get unit tests as standard practice.

**Primary recommendation:** Implement three custom hooks (`useProjects`, `useTimeEntries`, `useTimer`) that encapsulate Dataverse calls and local state. Build four UI pages/components on top of them: Project list + create/edit form, Time Entry list + create/edit form, and a Timer widget. Keep all Dataverse calls inside the hooks; components receive data and callbacks as props.

---

## Standard Stack

### Core (all already installed — no new npm installs needed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | ^19.2.0 | UI, hooks, state | Already in use |
| TypeScript | ~5.9.3 | Type safety | Already in use |
| react-router-dom | ^7.13.1 | Navigation, route params | Already in use |
| Vitest | ^4.0.18 | Unit tests | Already configured |
| @testing-library/react | ^16.3.2 | Component/hook tests | Already installed |
| @testing-library/jest-dom | ^6.9.1 | Custom matchers | Already installed |

### No New Libraries Required

Phase 2 deliberately uses no additional npm packages:
- Forms: native HTML `<form>` with `useState` controlled inputs — sufficient for this scope
- Date input: native `<input type="date">` — returns `YYYY-MM-DD` string, matches `TimeEntry.date` type directly
- Timer display: `setInterval` + `Date.now()` — no library needed
- No UI component library is in scope; the project has no CSS framework installed (only plain CSS in `src/index.css` and `src/App.css`)

### Alternatives Considered
| Instead of | Could Use | Why We Don't |
|------------|-----------|--------------|
| Native `<form>` + `useState` | React Hook Form, Formik | No library installed; forms are simple enough that custom solution is fine here |
| `setInterval` timer | Third-party timer hook | Trivial to implement; no dependency justified |
| Plain CSS | Tailwind, CSS Modules | No CSS framework in project; add inline or extend existing CSS files |

---

## Architecture Patterns

### Recommended Project Structure After Phase 2
```
src/
├── config/
│   └── dataverse.ts         # PUBLISHER_PREFIX, TABLES, COLUMNS, ROLE_NAMES (unchanged)
├── types/
│   └── DataverseTypes.ts    # Project, TimeEntry, CurrentUser etc (unchanged)
├── services/
│   └── DataverseService.ts  # All Dataverse calls (small additions only)
├── hooks/
│   ├── useCurrentUser.ts    # Existing
│   ├── useProjects.ts       # NEW: fetch projects, create, update, archive
│   ├── useTimeEntries.ts    # NEW: fetch entries, create, update, delete
│   └── useTimer.ts          # NEW: start/stop persistent timer
├── components/
│   ├── AppShell.tsx         # Existing (extend nav links)
│   ├── RoleBadge.tsx        # Existing
│   ├── ProjectForm.tsx      # NEW: create/edit project form
│   ├── TimeEntryForm.tsx    # NEW: manual entry form
│   └── TimerWidget.tsx      # NEW: start/stop timer UI
└── pages/
    ├── HomePage.tsx         # Existing (can link to timer)
    ├── ProjectsPage.tsx     # REPLACE stub: project list + form
    └── TimeEntryPage.tsx    # NEW: time entry list + form + timer
```

### Pattern 1: Data Fetching Hook with Loading/Error State

**What:** Each entity gets a custom hook that owns fetching, loading, error, and mutation callbacks. Components receive data and callbacks as props — they never call DataverseService directly.

**When to use:** Every Dataverse-backed entity in Phase 2 (Projects, TimeEntries).

```typescript
// src/hooks/useProjects.ts
import { useState, useEffect, useCallback } from 'react'
import type { Project } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'

interface UseProjectsResult {
  projects: Project[]
  activeProjects: Project[]       // pre-filtered: isArchived === false
  loading: boolean
  error: string | null
  createProject: (data: Omit<Project, 'id' | 'createdOn'>) => Promise<void>
  updateProject: (id: string, data: Partial<Project>) => Promise<void>
  archiveProject: (id: string) => Promise<void>
  refresh: () => void
}

export function useProjects(): UseProjectsResult {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    DataverseService.getProjects()
      .then(({ value }) => {
        if (!cancelled) {
          setProjects(value)
          setError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unknown error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [refreshToken])

  const refresh = useCallback(() => setRefreshToken((n) => n + 1), [])

  const createProject = useCallback(
    async (data: Omit<Project, 'id' | 'createdOn'>) => {
      await DataverseService.createProject(data)
      refresh()
    },
    [refresh],
  )

  const updateProject = useCallback(
    async (id: string, data: Partial<Project>) => {
      await DataverseService.updateProject(id, data)
      refresh()
    },
    [refresh],
  )

  const archiveProject = useCallback(
    async (id: string) => {
      await DataverseService.updateProject(id, { isArchived: true })
      refresh()
    },
    [refresh],
  )

  const activeProjects = projects.filter((p) => !p.isArchived)

  return { projects, activeProjects, loading, error, createProject, updateProject, archiveProject, refresh }
}
```

### Pattern 2: OData Filter for Active Projects (PROJ-03 / PROJ-04)

**What:** The DataverseService `getProjects()` currently fetches all projects. For PROJ-03/PROJ-04 the active project list is filtered in the hook (client-side) from the full list. An alternative is a server-side `$filter` — but because the project list will typically be small (< 100) and the full list is needed for the project management page anyway, client-side filtering is simpler.

**When to use:** Always filter `activeProjects` from the hook result; never pass archived projects to the time entry form.

```typescript
// Client-side filter (in useProjects hook):
const activeProjects = projects.filter((p) => !p.isArchived)

// Alternative server-side OData filter (if needed for performance):
// GET cr_tt_projects?$filter=cr_tt_isarchived eq false&$select=...
// Pass filter string to DataverseService.getTimeEntries(filter) pattern
```

### Pattern 3: Persistent Timer (TIME-01 / TIME-02)

**What:** Timer state is backed by a `TimeEntry` row in Dataverse. Starting a timer creates/updates a row with `timerStart` set. Stopping calculates elapsed hours and finalizes the row (`timerStart = null`, `hours = elapsed`). On app mount, the hook queries for any open timer entry.

**Critical decision from Phase 1:** Always `await` the Dataverse write before updating local UI state — if the write fails, the timer must not appear to be running.

```typescript
// src/hooks/useTimer.ts
import { useState, useEffect, useRef, useCallback } from 'react'
import type { TimeEntry, CurrentUser } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'

interface UseTimerResult {
  isRunning: boolean
  elapsedSeconds: number
  activeEntry: TimeEntry | null
  start: (projectId: string, isBillable: boolean) => Promise<void>
  stop: (description: string) => Promise<void>
  error: string | null
}

export function useTimer(user: CurrentUser | null): UseTimerResult {
  const [activeEntry, setActiveEntry] = useState<TimeEntry | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // On mount: resume any open timer for this user
  useEffect(() => {
    if (!user) return
    let cancelled = false

    DataverseService.getTimeEntries(`cr_tt_timerstart ne null and _ownerid_value eq ${user.id}`)
      .then(({ value }) => {
        if (cancelled || value.length === 0) return
        const open = value[0]  // only one open timer per user expected
        setActiveEntry(open)
      })
      .catch(() => {/* silent — timer absence is safe */})

    return () => { cancelled = true }
  }, [user])

  // Drive interval when activeEntry has a timerStart
  useEffect(() => {
    if (!activeEntry?.timerStart) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      intervalRef.current = null
      return
    }

    const startMs = new Date(activeEntry.timerStart).getTime()
    const tick = () => setElapsedSeconds(Math.floor((Date.now() - startMs) / 1000))
    tick()  // immediate first tick
    intervalRef.current = setInterval(tick, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [activeEntry])

  const start = useCallback(
    async (projectId: string, isBillable: boolean) => {
      if (!user) return
      const timerStart = new Date().toISOString()
      // Write FIRST, update UI after success
      await DataverseService.createTimeEntry({
        projectId,
        date: timerStart.split('T')[0],
        hours: 0,
        description: null,
        isBillable,
        timerStart,
        ownerId: user.id,
      })
      // Re-fetch to get the server-assigned ID
      const { value } = await DataverseService.getTimeEntries(
        `cr_tt_timerstart ne null and _ownerid_value eq ${user.id}`,
      )
      if (value.length > 0) setActiveEntry(value[0])
    },
    [user],
  )

  const stop = useCallback(
    async (description: string) => {
      if (!activeEntry?.timerStart) return
      const startMs = new Date(activeEntry.timerStart).getTime()
      const hours = (Date.now() - startMs) / 3_600_000
      await DataverseService.updateTimeEntry(activeEntry.id, {
        hours: Math.round(hours * 100) / 100,
        description,
        timerStart: null,
      })
      setActiveEntry(null)
      setElapsedSeconds(0)
    },
    [activeEntry],
  )

  return {
    isRunning: !!activeEntry?.timerStart,
    elapsedSeconds,
    activeEntry,
    start,
    stop,
    error,
  }
}
```

**Key implementation notes:**
- Timer persists: the `timerStart` ISO string is the single source of truth; elapsed is always `Date.now() - startTime`, never an accumulated counter in memory
- Only one open timer per user is expected; the query returns all open entries but only the first is used
- Stop writes hours rounded to 2 decimal places (`Math.round(hours * 100) / 100`)
- `null` for `timerStart` on stop: the Dataverse PATCH sends `cr_tt_timerstart: null` which clears the field

### Pattern 4: Form Component (Create / Edit)

**What:** A single `ProjectForm` component handles both create and edit. When an `initialValues` prop is provided, it's an edit form; when absent, it's a create form.

**When to use:** PROJ-01 and PROJ-02 share the same form component.

```typescript
// src/components/ProjectForm.tsx (shape only — not complete implementation)
interface ProjectFormProps {
  initialValues?: Pick<Project, 'name' | 'description' | 'isBillable'>
  onSubmit: (data: Pick<Project, 'name' | 'description' | 'isBillable'>) => Promise<void>
  onCancel: () => void
}

export function ProjectForm({ initialValues, onSubmit, onCancel }: ProjectFormProps) {
  const [name, setName] = useState(initialValues?.name ?? '')
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [isBillable, setIsBillable] = useState(initialValues?.isBillable ?? true)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError(null)
    try {
      await onSubmit({ name, description: description || null, isBillable })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submit failed')
    } finally {
      setSubmitting(false)
    }
  }
  // ...
}
```

### Pattern 5: Ownership Filter for Time Entries (TIME-04 / TIME-05)

**What:** When fetching time entries for the current user, filter by `_ownerid_value eq <userId>` using the OData `$filter` parameter. The `_ownerid_value` is the Dataverse system column name for the `ownerid` lookup field in OData queries (note the leading underscore and `_value` suffix — this is an OData convention for lookup field values).

**When to use:** `useTimeEntries` must always filter by owner to prevent employees from seeing or modifying others' entries.

```typescript
// Filter pattern for user-scoped time entry queries
const filter = `_ownerid_value eq ${user.id} and cr_tt_timerstart eq null`
// Note: timerStart eq null excludes active timer entries from the manual entry list
// (timer entries are handled by useTimer, not useTimeEntries)

// OData $filter syntax for null check:
// cr_tt_timerstart eq null    — entries with no active timer
// cr_tt_timerstart ne null    — entries with active timer
```

### Pattern 6: DataverseService Extensions Needed

The existing `DataverseService` needs two targeted additions:

```typescript
// Addition 1: getActiveProjects() — convenience method, optional
// (useProjects can filter client-side from getProjects())

// Addition 2: mapDataverseToTimeEntry — the existing mapping in getTimeEntries()
// uses inline mapping. Add a dedicated mapper function like mapDataverseToProject
// for consistency and testability.

// The timerStart null PATCH — Dataverse accepts null for optional fields.
// No special handling needed beyond sending null in the JSON body:
// PATCH cr_tt_timeentries(id) { "cr_tt_timerstart": null }
```

### Anti-Patterns to Avoid

- **Calling DataverseService from components directly:** All Dataverse access goes through hooks. Components receive data and callbacks. Never import DataverseService into a component file.
- **Accumulating elapsed time in state:** Never do `setSeconds(s => s + 1)` in a timer. Always compute `Date.now() - startMs` on each tick — this is drift-free and survives tab sleep/throttling.
- **Mutating timer rows with hours=0 still visible:** A timer entry with `timerStart` set should NOT appear in the regular time entry list. Filter `cr_tt_timerstart eq null` when fetching manual entries.
- **Blocking UI on async Dataverse write in forms:** Show `submitting` state during the write. Do not disable the entire page. Re-enable form on error so user can retry.
- **Not checking ownership on delete:** `DataverseService.deleteTimeEntry(id)` does not enforce ownership — that is the app's responsibility. Only show delete UI for entries owned by the current user (`entry.ownerId === user.id`).
- **Using `Date` object for hours calculation before rounding:** Timer hours must be rounded before storage. `hours = elapsed / 3_600_000` produces many decimal places — round to 2dp.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Drift-free timer | Accumulating counter in `setInterval` | `Date.now() - startMs` on each tick | Browser tabs sleep/throttle — accumulators drift; subtraction from stored time is always correct |
| Form validation library | Custom validation framework | Simple `if (!name.trim())` inline guards | Forms have 2-4 fields; full validation library is overkill |
| Optimistic UI updates | Complex local state + rollback | Re-fetch from Dataverse after mutation | Dataverse is the source of truth; re-fetch is simple and correct; no stale data risk |
| Custom modal/dialog | DIY `<div>` overlay | Native `<dialog>` element or inline form reveal | `<dialog>` is well-supported (all modern browsers); no third-party needed |

**Key insight:** The app's data volume is inherently small (one user's time entries per day/week). There is no performance case for optimistic updates or complex caching. Re-fetching after every mutation is the correct approach.

---

## Common Pitfalls

### Pitfall 1: OData Lookup Field Filter Syntax
**What goes wrong:** `$filter=ownerid eq <guid>` returns 0 results or an OData error.
**Why it happens:** Dataverse OData uses `_<fieldname>_value` for filtering on lookup field values. The correct column name for the system `ownerid` lookup in `$filter` is `_ownerid_value`, not `ownerid`.
**How to avoid:** Always use `_ownerid_value eq <guid>` in `$filter` for ownership queries.
**Warning signs:** Filter returns empty results even when entries exist, or Dataverse returns a 400 error mentioning an unknown property.

### Pitfall 2: timerStart Null Clearing in PATCH
**What goes wrong:** Sending `{ "cr_tt_timerstart": undefined }` in a PATCH body does NOT clear the field — it is silently ignored. The timer never stops in Dataverse even though the UI shows stopped.
**Why it happens:** JavaScript `JSON.stringify()` omits `undefined` values. `null` is preserved.
**How to avoid:** Always explicitly send `null` (not `undefined`) to clear a nullable Dataverse field: `{ cr_tt_timerstart: null }`. The `mapTimeEntryToDataverse` mapper must handle `null` — add a check: `if ('timerStart' in data) mapped[COLUMNS.timeEntry.timerStart] = data.timerStart ?? null`.
**Warning signs:** Timer reappears after page reload even after clicking Stop.

### Pitfall 3: Multiple Open Timers Per User
**What goes wrong:** User starts a timer, closes browser before stopping, then starts another timer. Now two rows have `timerStart` set. The resume query finds both and picks one arbitrarily.
**Why it happens:** No database constraint prevents multiple open timer rows.
**How to avoid:** Before calling `createTimeEntry` for a new timer, check if there is already an open timer (use the same query as resume). If found, either auto-stop it or show an error. The simplest approach: on `start()`, first stop any existing open timer entry silently (set `hours = 0`, `timerStart = null`), then create the new one.
**Warning signs:** User sees "wrong" timer time on resume; time entries with `hours: 0` accumulate.

### Pitfall 4: Date Input Format Mismatch
**What goes wrong:** `<input type="date">` returns `YYYY-MM-DD`. Dataverse `Date Only` columns store and return ISO dates in a similar format but may include time (`2026-03-12T00:00:00Z`). Comparing or displaying these directly causes mismatches.
**Why it happens:** Dataverse OData returns `Date Only` fields as full ISO strings when using `$select`. The HTML date input expects `YYYY-MM-DD`.
**How to avoid:** Strip the time part when loading into the form: `entry.date.split('T')[0]`. When sending to Dataverse, send only `YYYY-MM-DD` — Dataverse accepts this for Date Only columns.
**Warning signs:** Date picker shows wrong date or no date after populating from a fetched time entry.

### Pitfall 5: StrictMode Double-Mount Fires Timer Twice
**What goes wrong:** In development, React 19 StrictMode double-mounts effects. The timer `useEffect` that queries for open timers fires twice. Two concurrent queries run; both set `activeEntry`. The interval fires twice.
**Why it happens:** React StrictMode intentionally unmounts and remounts effects in dev to surface cleanup bugs.
**How to avoid:** Use the `cancelled` flag pattern (already established in `useCurrentUser`). The second effect run immediately cancels the first via the cleanup function — only the second query result is applied.
**Warning signs:** Console shows two Dataverse queries for open timer on mount in dev; timer ticks twice as fast in development.

### Pitfall 6: Hours Precision for Short Timer Entries
**What goes wrong:** User starts and stops a timer within seconds. `hours` is stored as `0.001...` or similar. The timesheet later can't sum to clean numbers.
**Why it happens:** No rounding applied before write.
**How to avoid:** Round to 2 decimal places before storing: `Math.round(hours * 100) / 100`. Minimum meaningful entry is 0.01 hours (~36 seconds). Consider a minimum floor: if elapsed < 60 seconds, store `0.02` (1 minute) or warn the user.
**Warning signs:** Timesheet totals show many decimal places; entries like `0.0003` appear in the list.

---

## Code Examples

Verified patterns from project's own established conventions:

### Elapsed Time Display Formatter
```typescript
// src/utils/formatters.ts (new utility — follows existing utils/ convention from CLAUDE.md)
export function formatElapsed(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatHours(hours: number): string {
  return `${hours.toFixed(2)}h`
}
```

### OData Filter for Ownership
```typescript
// Used in useTimeEntries and useTimer
// Source: Dataverse OData 4.0 - lookup field filter convention
// https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query-data-web-api

const ownerFilter = `_ownerid_value eq ${userId}`
const manualEntriesFilter = `_ownerid_value eq ${userId} and ${COLUMNS.timeEntry.timerStart} eq null`
const openTimerFilter = `_ownerid_value eq ${userId} and ${COLUMNS.timeEntry.timerStart} ne null`
```

### AbortController Pattern for Hook Cleanup (established in useCurrentUser)
```typescript
// Established pattern — use in all new hooks that call DataverseService
useEffect(() => {
  let cancelled = false
  setLoading(true)

  DataverseService.getProjects()
    .then(({ value }) => {
      if (!cancelled) setProjects(value)
    })
    .catch((err) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Unknown error')
    })
    .finally(() => {
      if (!cancelled) setLoading(false)
    })

  return () => { cancelled = true }
}, [refreshToken])
```

### Controlled Form with Submit State
```typescript
// Established form pattern — prevents double-submit, shows inline error
const [submitting, setSubmitting] = useState(false)
const [submitError, setSubmitError] = useState<string | null>(null)

async function handleSubmit(e: React.FormEvent) {
  e.preventDefault()
  if (submitting) return
  setSubmitting(true)
  setSubmitError(null)
  try {
    await onSubmit(formData)
  } catch (err) {
    setSubmitError(err instanceof Error ? err.message : 'Submit failed')
  } finally {
    setSubmitting(false)
  }
}
```

### Import Type Convention (verbatimModuleSyntax is enabled)
```typescript
// CRITICAL: TypeScript verbatimModuleSyntax is enabled in this project
// All type-only imports MUST use `import type`
import type { Project, TimeEntry } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'
```

---

## State of the Art

| Old Approach | Current Approach | Impact on Phase 2 |
|--------------|------------------|-------------------|
| Accumulating timer counter | Derive from `Date.now() - startMs` | Always correct after sleep/throttle |
| BrowserRouter | HashRouter (already set) | No change needed |
| Inline Dataverse column names | TABLES/COLUMNS config (already set) | All new code reads from config |
| `import` for types | `import type` (required by verbatimModuleSyntax) | Every new file must follow this |

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^4.0.18 + @testing-library/react ^16.3.2 |
| Config file | `vitest.config.ts` (project root) — environment: jsdom, globals: true |
| Quick run command | `npm test` (runs `vitest run`) |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PROJ-01 | `useProjects.createProject()` calls DataverseService.createProject with correct data | unit (mocked) | `npm test -- useProjects` | Wave 0 |
| PROJ-02 | `useProjects.updateProject()` calls DataverseService.updateProject with changed fields | unit (mocked) | `npm test -- useProjects` | Wave 0 |
| PROJ-03 | `useProjects.archiveProject()` calls updateProject with `{ isArchived: true }`; `activeProjects` excludes archived entries | unit (mocked) | `npm test -- useProjects` | Wave 0 |
| PROJ-04 | `activeProjects` from `useProjects` contains no archived projects | unit (mocked) | `npm test -- useProjects` | Wave 0 |
| TIME-01 | `useTimer.start()` writes a TimeEntry with timerStart set; `isRunning` becomes true | unit (mocked + fake timers) | `npm test -- useTimer` | Wave 0 |
| TIME-02 | On mount with open timer row, `useTimer` resumes and sets correct `elapsedSeconds` | unit (mocked + fake timers) | `npm test -- useTimer` | Wave 0 |
| TIME-03 | `useTimeEntries.createEntry()` calls DataverseService.createTimeEntry with all required fields | unit (mocked) | `npm test -- useTimeEntries` | Wave 0 |
| TIME-04 | `useTimeEntries.updateEntry()` calls DataverseService.updateTimeEntry | unit (mocked) | `npm test -- useTimeEntries` | Wave 0 |
| TIME-05 | `useTimeEntries.deleteEntry()` calls DataverseService.deleteTimeEntry with correct id | unit (mocked) | `npm test -- useTimeEntries` | Wave 0 |
| TIME-06 | TimeEntryForm renders billable checkbox; `isBillable` is passed to createEntry | unit (RTL render) | `npm test -- TimeEntryForm` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/hooks/__tests__/useProjects.test.ts` — covers PROJ-01 through PROJ-04
- [ ] `src/hooks/__tests__/useTimeEntries.test.ts` — covers TIME-03, TIME-04, TIME-05
- [ ] `src/hooks/__tests__/useTimer.test.ts` — covers TIME-01, TIME-02 (requires `vi.useFakeTimers()`)
- [ ] `src/components/__tests__/TimeEntryForm.test.tsx` — covers TIME-06 (RTL render test)
- [ ] `src/utils/formatters.test.ts` — covers `formatElapsed` and `formatHours` utilities

*(Existing test infrastructure — vitest.config.ts, jsdom, @testing-library/react — is already in place. No framework install needed.)*

---

## Open Questions

1. **COLUMNS.timeEntry.projectId — Lookup field write format**
   - What we know: For Dataverse OData, writing to a lookup field via POST/PATCH uses the navigation property pattern: `"cr_tt_projectid@odata.bind": "/cr_tt_projects(guid)"` rather than just the GUID.
   - What's unclear: The existing `DataverseService.createTimeEntry` maps `projectId` directly to `COLUMNS.timeEntry.projectId` (i.e., `cr_tt_projectid`). Whether this plain-GUID approach works for creating a new record (vs. using `@odata.bind`) needs verification when tested against a real Dataverse environment.
   - Recommendation: Test `createTimeEntry` against real Dataverse in the first plan of Phase 2. If the plain GUID approach fails with a 400, switch to `"cr_tt_projectid@odata.bind": "/cr_tt_projects(${projectId})"`. The planner should add a verification step for this.

2. **timerStart null PATCH — Does mapTimeEntryToDataverse handle null correctly?**
   - What we know: The current `mapTimeEntryToDataverse` checks `if ('timerStart' in data && data.timerStart !== undefined)`. If `data.timerStart = null`, the condition is true (`null !== undefined`) so `null` IS included in the mapped body. This is correct.
   - What's unclear: Whether `null` sent in a PATCH body actually clears a Date/DateTime field in Dataverse (vs. being ignored).
   - Recommendation: Verify null-clear behavior with a direct Dataverse PATCH test. If null does not clear, the alternative is to use DELETE on the specific property: `DELETE /cr_tt_timeentries(id)/cr_tt_timerstart`.

3. **_ownerid_value filter — will it work for standard Dataverse system user lookup?**
   - What we know: `_ownerid_value eq <guid>` is the documented OData pattern for filtering on system lookup columns. `ownerid` is a system column — not a custom column — so the OData filter convention should apply.
   - What's unclear: The exact GUID format — whether it needs to be quoted or unquoted in the `$filter` string.
   - Recommendation: Dataverse OData GUIDs in `$filter` are unquoted for GUID literals: `_ownerid_value eq <guid>` (no quotes). If this fails, try wrapping in single quotes. Add a validation step in the first plan to confirm this works.

4. **Navigation extension for Time Entry page**
   - What we know: `AppShell.tsx` currently has links to `"/"` and `"/projects"`. A `TimeEntryPage` at `"/time"` will need to be added to both the router and the nav.
   - What's unclear: Whether the router configuration in `App.tsx` should also add a dedicated timer route or keep timer as part of the time entry page.
   - Recommendation: Keep timer on the `TimeEntryPage` (route `"/time"`) — no separate timer route. Add `"/time"` to `AppShell` nav and `App.tsx` router.

---

## Sources

### Primary (HIGH confidence)
- Existing codebase — `src/services/DataverseService.ts`, `src/types/DataverseTypes.ts`, `src/config/dataverse.ts` — Phase 1 implementation is the authoritative source for all extension patterns
- Existing `src/hooks/useCurrentUser.ts` — establishes the `cancelled` flag + AbortController cleanup pattern for all Phase 2 hooks
- Phase 1 RESEARCH.md — `$filter`, OData patterns, service architecture decisions documented and verified against official docs
- [Dataverse Web API Query Data](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query-data-web-api) — OData filter syntax, lookup field filter convention (`_field_value`)

### Secondary (MEDIUM confidence)
- Dataverse OData 4.0 `@odata.bind` pattern for lookup writes — standard practice documented in community and official samples; exact behavior with plain GUID needs runtime verification (see Open Questions)
- `setInterval` drift behavior — well-known browser behavior; `Date.now() - startMs` is the established solution across the React community

### Tertiary (LOW confidence)
- Null-clear PATCH behavior for Date columns in Dataverse — expected to work based on OData spec; unverified against this specific environment

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new libraries; all stack components proven in Phase 1
- Hook architecture: HIGH — direct extension of useCurrentUser pattern already in codebase
- Timer persistence: HIGH — decided in Phase 1, timerStart column exists in schema and DataverseService
- OData filter syntax: MEDIUM — documented pattern; _ownerid_value convention needs runtime verification
- Lookup write format: LOW — plain GUID vs @odata.bind needs runtime test against real Dataverse

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable stack; Dataverse API conventions are stable)

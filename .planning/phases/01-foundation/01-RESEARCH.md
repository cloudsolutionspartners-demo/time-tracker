# Phase 1: Foundation - Research

**Researched:** 2026-03-12
**Domain:** Power Apps Code App + Vite + React + Dataverse Web API
**Confidence:** MEDIUM-HIGH (official docs confirmed; some raw-fetch nuances are LOW due to CLAUDE.md diverging from the standard SDK approach)

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FNDN-01 | Dataverse tables designed and created (Projects, Time Entries, Timesheets) | Schema design section covers table columns, relationships, publisher prefix requirement |
| FNDN-02 | DataverseService provides typed CRUD operations for all tables | DataverseService.ts patterns, raw fetch() approach, OData headers, and base-URL derivation documented |
| FNDN-03 | App detects current user role (employee vs admin) from Dataverse | WhoAmI + systemuserroles_association query pattern documented |
| FNDN-04 | HashRouter navigation with `base: './'` for Power Apps deployment | Vite base config and HashRouter/createHashRouter pattern documented; 404-on-reload cause explained |
</phase_requirements>

---

## Summary

Power Apps Code Apps are Vite-based React SPAs deployed via `pac code push` and hosted inside the Power Apps platform. The platform handles Entra authentication and routes Dataverse API requests through its middleware — the app itself never deals with OAuth tokens. The "official" SDK pattern (`@microsoft/power-apps` with generated typed services) is well-documented and handles auth transparently. However, **CLAUDE.md mandates raw `fetch()` through `DataverseService.ts`** — this is a deliberate project constraint that diverges from the SDK approach. This is viable because Power Apps Code App middleware proxies API requests, so when running inside Power Apps the base URL resolves correctly via `window.location.origin`; no token management is required in the app code.

A critical production-blocking constraint: `vite.config.ts` must set `base: "./"` or all asset references in `dist/index.html` will use absolute paths that break under the Power Apps hosting path. `HashRouter` (not `BrowserRouter`) is mandatory because Power Apps static hosting cannot redirect 404s back to `index.html` — HashRouter eliminates server-side routing dependency entirely.

React 19 is what the current scaffolding ships with (`"react": "^19.2.0"`). The `@microsoft/power-apps` SDK required React 18.2.0 specifically for earlier releases, but because this project uses **raw fetch() with no SDK dependency**, the React 19 constraint does not apply here. The project can stay on React 19.

**Primary recommendation:** Initialize `pac code init`, set `base: "./"` in Vite config, implement `DataverseService.ts` with raw `fetch()` using `window.location.origin + "/api/data/v9.2/"` as the base URL, add Dataverse tables manually in Power Apps maker portal, implement WhoAmI + role query for user detection, and use `createHashRouter` from `react-router-dom`.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.2.x (already in package.json) | UI layer | Already scaffolded; no SDK dependency removes React 18 constraint |
| TypeScript | ~5.9.3 (already in package.json) | Type safety | Already scaffolded |
| Vite | ^8.0.0-beta.13 (already in package.json — PINNED) | Build tool | Already scaffolded; `base: "./"` required |
| react-router-dom | ^7.x | Client-side routing | HashRouter eliminates server-side routing dependency |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @microsoft/power-apps | NOT used in this project | Power Apps SDK | Intentionally excluded — raw fetch() per CLAUDE.md |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Raw fetch() | @microsoft/power-apps generated services | SDK gives typed auto-generated CRUD but adds SDK dependency, React 18 constraint, and generated file sprawl |
| HashRouter | BrowserRouter | BrowserRouter requires server-side fallback; Power Apps static host has no 404 redirect — HashRouter just works |
| Manual table creation | pac code add-data-source -a dataverse | pac tooling generates typed services but is the SDK pattern; manual tables + raw fetch is the project's approach |

**Installation:**
```bash
npm install react-router-dom
```

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── main.tsx                    # Entry point — createRoot into div#root
├── App.tsx                     # Router setup — createHashRouter
├── services/
│   └── DataverseService.ts     # ALL Dataverse calls go here (CLAUDE.md rule)
├── hooks/
│   └── useCurrentUser.ts       # Fetches current user + role on mount
├── types/
│   ├── Contact.ts              # (future) — per CLAUDE.md structure
│   └── DataverseTypes.ts       # Common Dataverse response types
├── components/
│   ├── AppShell.tsx            # Layout wrapper
│   └── RoleBadge.tsx           # Displays detected role (proof for FNDN-03)
└── pages/
    ├── HomePage.tsx            # Route "/" — smoke test page
    └── ProjectsPage.tsx        # Route "/projects" — second route for FNDN-04
```

### Pattern 1: Vite Configuration for Power Apps

**What:** `base: "./"` makes all asset paths relative so they resolve correctly regardless of the hosting path inside Power Apps.
**When to use:** Always — this is mandatory for `pac code push` deployment.

```typescript
// vite.config.ts
// Source: https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/create-an-app-from-scratch
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '::',
    port: 3000,
  },
})
```

### Pattern 2: DataverseService.ts — Raw Fetch

**What:** All Dataverse calls go through this single service file using `fetch()`. The base URL is derived from `window.location.origin` at runtime, which resolves to the Power Apps environment URL when deployed.
**When to use:** Every Dataverse operation in the app.

```typescript
// src/services/DataverseService.ts
// Source: CLAUDE.md constraint + Dataverse Web API docs (https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/overview)

const API_VERSION = 'v9.2';

function getApiBase(): string {
  // When running inside Power Apps, window.location.origin IS the environment host.
  // Power Apps middleware proxies /api/data/* requests to Dataverse automatically.
  return `${window.location.origin}/api/data/${API_VERSION}`;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${getApiBase()}/${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'OData-MaxVersion': '4.0',
      'OData-Version': '4.0',
      ...options.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`Dataverse error: ${response.status} ${response.statusText}`);
  }
  if (response.status === 204) return undefined as T; // No-content (create/update/delete)
  return response.json() as Promise<T>;
}

export const DataverseService = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: (path: string, body: unknown) =>
    request<void>(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'If-Match': '*' },
    }),
  delete: (path: string) =>
    request<void>(path, { method: 'DELETE' }),
};
```

### Pattern 3: Current User + Role Detection (FNDN-03)

**What:** Two-step fetch. First call `WhoAmI` to get the current user's `systemuserid`, then expand `systemuserroles_association` on that user and check role names.
**When to use:** On app mount. Drives role-based UI.

```typescript
// Step 1: WhoAmI
// GET /api/data/v9.2/WhoAmI
// Returns: { UserId, BusinessUnitId, OrganizationId }
// Source: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/reference/whoami

// Step 2: Fetch user + roles
// GET /api/data/v9.2/systemusers(<UserId>)?$select=fullname,internalemailaddress&$expand=systemuserroles_association($select=name)
// Returns: { fullname, internalemailaddress, systemuserroles_association: [{ name }] }

// Role detection:
// - If any role.name === "Time Tracker Admin" => role = 'admin'
// - Otherwise => role = 'employee'
```

**Important:** The exact role names depend on what is configured in the Dataverse environment. The planner must treat role names as environment-specific constants defined in a config file, not hardcoded strings.

### Pattern 4: HashRouter for Power Apps Deployment (FNDN-04)

**What:** Use `createHashRouter` from `react-router-dom`. All routes live after the `#` in the URL — no server-side routing required.
**When to use:** Always for Power Apps Code App hosting.

```typescript
// src/App.tsx
// Source: https://reactrouter.com/6.30.3/router-components/hash-router + react-router v7 docs
import { createHashRouter, RouterProvider } from 'react-router-dom';
import HomePage from './pages/HomePage';
import ProjectsPage from './pages/ProjectsPage';

const router = createHashRouter([
  { path: '/', element: <HomePage /> },
  { path: '/projects', element: <ProjectsPage /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
```

### Pattern 5: Power Apps Code App Initialization

**What:** After the Vite app exists, run `pac code init` to generate `power.config.json` which enables `pac code push`.
**When to use:** Once, before any deployment.

```bash
# Authenticate first
pac auth create
pac env select --environment <Your environment ID>

# Initialize code app metadata (generates power.config.json)
pac code init --displayname "Time Tracker"

# Build + deploy
npm run build
pac code push
# Or combined:
npm run build | pac code push
```

### Anti-Patterns to Avoid

- **BrowserRouter in static hosting:** Results in 404 on any direct-link or page reload beyond the root. Use `createHashRouter` instead.
- **Absolute Vite base path (default `/`):** Breaks all asset loads after `pac code push` because dist assets get served from a path-prefixed URL. Always use `base: "./"`.
- **Hardcoding Dataverse role names:** Role names (`"Time Tracker Admin"` etc.) must match what was configured in the environment. Store as config constants, never inline magic strings scattered across the code.
- **Hardcoding the publisher prefix:** Custom Dataverse table logical names include a publisher prefix (e.g., `cr_projects`, `abc_timeentries`). This prefix varies per environment and cannot be determined from code — it must be read from the environment during FNDN-01 table creation.
- **Using `getApiBase()` during SSR or test environments:** `window.location.origin` is `"http://localhost:3000"` in dev — the dev proxy via `npm run dev` + `pac code run` handles routing. Tests must mock `DataverseService`.
- **Awaiting Dataverse before rendering:** Keep the app shell visible immediately. Use loading states — never block the React tree on an async fetch.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Client-side routing | Custom hash parsing or history manipulation | `react-router-dom` createHashRouter | Edge cases: nested routes, params, navigation guards |
| OData query building | String concatenation for `$filter`, `$expand` | Structured builder or careful parameterization | SQL injection analog — OData injections are real |
| Retry / error handling | Custom retry loops in each service call | Centralized `request()` wrapper in DataverseService | Consistency; avoids forgetting retries in any one call |

**Key insight:** The Dataverse Web API is OData v4 — its filtering, expansion, and pagination syntax has many edge cases. Keep all query logic in `DataverseService.ts` so it can be tested and maintained in one place.

---

## Common Pitfalls

### Pitfall 1: Blank Screen After pac code push
**What goes wrong:** App loads a white screen. No errors in Power Apps, but the console shows 404 on JS/CSS assets like `/assets/index-xxxxx.js`.
**Why it happens:** Vite defaults to `base: "/"` which emits absolute asset paths. Power Apps serves the app from a non-root path, so absolute paths 404.
**How to avoid:** Set `base: "./"` in `vite.config.ts` before the first build. Verify `dist/index.html` uses `./assets/...` paths, not `/assets/...`.
**Warning signs:** `index.html` in dist contains `src="/assets/..."` instead of `src="./assets/..."`.

### Pitfall 2: 404 on Route Reload (BrowserRouter)
**What goes wrong:** Navigating to `/projects` works, but refreshing the browser gives a 404.
**Why it happens:** Power Apps static host serves only `index.html` at the root. Deep-link URLs like `/projects` are unknown to the server.
**How to avoid:** Use `createHashRouter`. The route `/projects` becomes `/#/projects` — everything after `#` is client-only.
**Warning signs:** Navigation works on first load but breaks on refresh or direct link.

### Pitfall 3: Dataverse API Call Fails in Dev with 401
**What goes wrong:** `fetch('/api/data/v9.2/WhoAmI')` returns 401 in local dev.
**Why it happens:** `npm run dev` alone doesn't proxy Dataverse requests. The `pac code run` sidecar (or newer `npx @microsoft/power-apps dev`) must be running to provide the authenticated proxy.
**How to avoid:** Run development as `npm run dev` AND `pac code run` together (or configure them in a combined dev script). Never test Dataverse calls against localhost without the pac middleware.
**Warning signs:** 401 or CORS errors in dev console on any `/api/data/` request.

### Pitfall 4: Publisher Prefix Unknown at Code-Write Time
**What goes wrong:** Code hardcodes `cr_projects` but the environment publisher prefix is `abc_` — every Dataverse call 404s on the table name.
**Why it happens:** The publisher prefix is set in the Dataverse environment when the solution/publisher is created. It cannot be inferred from the codebase.
**How to avoid:** During FNDN-01 (table creation), record the publisher prefix and put it in a `src/config/dataverse.ts` constants file. All table logical names read from that one file.
**Warning signs:** Dataverse API returns "EntityType not found" or similar on table queries.

### Pitfall 5: React 19 Breaking Changes in Strict Mode
**What goes wrong:** `useEffect` fires unexpectedly or cleanup order differs; double-mount in StrictMode causes duplicate Dataverse calls on mount.
**Why it happens:** React 19 in StrictMode double-invokes effects in development to surface cleanup bugs.
**How to avoid:** Implement proper cleanup in `useEffect` (abort controllers for fetch). Guard state updates after unmount. This is a code quality issue, not a blocking one.
**Warning signs:** Double WhoAmI calls in dev console; state updates on unmounted component warnings.

### Pitfall 6: Vite 8 Beta Is Unstable
**What goes wrong:** Build behaves differently than expected; specific plugins break; rolldown-vite quirks surface.
**Why it happens:** Vite 8.0.0-beta.13 uses Rolldown as its bundler — a significant architectural change from Rollup/esbuild. Beta software has known regressions with some React and routing plugins.
**How to avoid:** The `package.json` already pins to `^8.0.0-beta.13` with an `overrides` block. Do NOT upgrade during Phase 1. Commit `package-lock.json` immediately after `npm install`. If build issues arise, the fallback is pinning to Vite 5.x.
**Warning signs:** Unexpected bundle output, asset hash changes between identical builds, TypeScript errors that don't exist in tsc standalone.

---

## Code Examples

Verified patterns from official sources:

### WhoAmI Call
```typescript
// Source: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/reference/whoami
// GET /api/data/v9.2/WhoAmI
// Response shape:
interface WhoAmIResponse {
  UserId: string;         // GUID of the current systemuser
  BusinessUnitId: string;
  OrganizationId: string;
}
```

### Fetch User + Roles
```typescript
// Source: Dataverse Web API OData expand pattern
// GET /api/data/v9.2/systemusers(<UserId>)?$select=fullname,internalemailaddress&$expand=systemuserroles_association($select=name)
interface SystemUserWithRoles {
  fullname: string;
  internalemailaddress: string;
  systemuserroles_association: Array<{ name: string }>;
}
```

### pac code init + pac code push
```bash
# Source: https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/create-an-app-from-scratch
pac auth create
pac env select --environment <env-id>
pac code init --displayname "Time Tracker"
npm run build | pac code push
```

### Dataverse Table Naming Convention
```
Custom table logical name format:  <publisher_prefix>_<tablename>
Example with prefix "cr":          cr_tt_project, cr_tt_timeentry, cr_tt_timesheet

OData collection name (plural):    cr_tt_projects, cr_tt_timeentries, cr_tt_timesheets
GET example: /api/data/v9.2/cr_tt_projects?$select=cr_tt_name,cr_tt_description
```

---

## Dataverse Table Design (FNDN-01)

This phase requires designing three tables. Columns listed are minimum viable for Phase 1; additional columns are added in later phases.

### Table: Project (`<prefix>_tt_project`)
| Column | Type | Notes |
|--------|------|-------|
| `<prefix>_tt_projectid` | Primary Key (GUID) | Auto |
| `<prefix>_tt_name` | Text (255) | Required |
| `<prefix>_tt_description` | Text (2000) | Optional |
| `<prefix>_tt_isbillable` | Boolean | Default: true |
| `<prefix>_tt_isarchived` | Boolean | Default: false |
| `createdon` | DateTime | System — auto |
| `ownerid` | Owner Lookup | System |

### Table: Time Entry (`<prefix>_tt_timeentry`)
| Column | Type | Notes |
|--------|------|-------|
| `<prefix>_tt_timeentryid` | Primary Key (GUID) | Auto |
| `<prefix>_tt_projectid` | Lookup → Project | Required |
| `<prefix>_tt_date` | Date | Date only |
| `<prefix>_tt_hours` | Decimal | Required |
| `<prefix>_tt_description` | Text (2000) | Optional |
| `<prefix>_tt_isbillable` | Boolean | Default: true |
| `<prefix>_tt_timerstart` | DateTime | Nullable — for timer |
| `ownerid` | Owner Lookup | System — links to employee |
| `createdon` | DateTime | System — auto |

### Table: Timesheet (`<prefix>_tt_timesheet`)
| Column | Type | Notes |
|--------|------|-------|
| `<prefix>_tt_timesheetid` | Primary Key (GUID) | Auto |
| `<prefix>_tt_weekstart` | Date | Start of the tracked week |
| `<prefix>_tt_status` | Choice | Draft / Submitted / Approved / Rejected |
| `<prefix>_tt_submittedby` | Lookup → SystemUser | Set on submit |
| `<prefix>_tt_approvedby` | Lookup → SystemUser | Nullable |
| `<prefix>_tt_rejectionreason` | Text (2000) | Nullable |
| `ownerid` | Owner Lookup | System |
| `createdon` | DateTime | System — auto |

**Prerequisite note:** Tables must be created manually in the Power Apps maker portal before any app code can query them. The publisher prefix is only known after environment setup — record it and store in `src/config/dataverse.ts`.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `pac code push` (PAC CLI) | `npx @microsoft/power-apps push` (npm CLI) | Dec 2025 (v1.0.4+) | pac CLI code commands deprecated in future — both work today |
| BrowserRouter on static hosts | HashRouter / createHashRouter | React Router v6+ | HashRouter is the reliable choice for any static/embedded host |
| Vite default `base: "/"` | `base: "./"` for subdirectory deploy | Always required | Not a change — a known requirement for non-root hosting |
| SDK-generated services | Raw fetch() (this project's approach) | Intentional project decision | More control, no SDK lock-in, requires manual auth awareness |

**Deprecated/outdated:**
- `pac code` CLI commands: Still work but will be replaced by the `@microsoft/power-apps` npm CLI. Not a concern for Phase 1.
- SDK v1.0.0 of `@microsoft/power-apps`: Deprecated — use `^1.0.3` or later. Not relevant since this project doesn't use the SDK.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None detected in package.json — must be added in Wave 0 |
| Config file | None — see Wave 0 |
| Quick run command | `npm test` (after setup) |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FNDN-01 | Dataverse tables created with correct columns | manual | N/A — environment state, not code | N/A |
| FNDN-02 | DataverseService.get/post/patch/delete send correct fetch calls | unit | `npm test -- DataverseService` | Wave 0 |
| FNDN-03 | useCurrentUser hook returns role 'admin' or 'employee' | unit (mocked) | `npm test -- useCurrentUser` | Wave 0 |
| FNDN-04 | App renders at /#/projects without 404 | smoke (manual deploy) | Manual: navigate to route, hard refresh | N/A |

**Note on FNDN-01 and FNDN-04:** These are environment/deployment validations that cannot be automated in unit tests. FNDN-01 is verified by successful Dataverse reads in FNDN-02's integration test (with real env) or by inspecting maker portal. FNDN-04 is verified by the Phase 1 success criterion: navigate to two routes in deployed app.

### Wave 0 Gaps
- [ ] `src/services/DataverseService.test.ts` — covers FNDN-02 (mocks global fetch)
- [ ] `src/hooks/useCurrentUser.test.ts` — covers FNDN-03 (mocks DataverseService)
- [ ] `vitest.config.ts` and test setup — framework not yet installed
- [ ] Framework install: `npm install --save-dev vitest @testing-library/react @testing-library/jest-dom jsdom` — none detected

---

## Open Questions

1. **Publisher prefix — unknown until environment is configured**
   - What we know: All custom Dataverse table logical names contain a publisher prefix set at environment/solution creation time
   - What's unclear: The actual prefix for this project's Dataverse environment
   - Recommendation: Make FNDN-01's first task "confirm publisher prefix, record in `src/config/dataverse.ts`"

2. **Vite 8 beta stability for this project**
   - What we know: Vite 8.0.0-beta.13 uses Rolldown; known regressions exist for some React-adjacent plugins; `@vitejs/plugin-react` was tested against rolldown-vite
   - What's unclear: Whether `@vitejs/plugin-react@5.1.1` fully supports Rolldown without issues
   - Recommendation: Pin exactly, commit package-lock.json immediately, run `npm run build` as the first task to surface any build issues before writing app code

3. **`pac code init` — is it needed if app is already an existing Vite project?**
   - What we know: `pac code init` generates `power.config.json` which `pac code push` requires
   - What's unclear: Whether `power.config.json` already exists (project was initialized via git, not pac degit)
   - Recommendation: Check for `power.config.json` existence as Phase 1 first step; if absent, run `pac code init --displayname "Time Tracker"`

4. **React 19 and the `@microsoft/power-apps` SDK**
   - What we know: Early SDK versions required React 18.2.0; this project does NOT use the SDK
   - What's unclear: Whether React 19 causes any issues with Power Apps hosting environment itself (not the SDK)
   - Recommendation: Proceed with React 19 (it's already in package.json); flag for re-evaluation only if the deployed app shows rendering errors in Power Apps host

---

## Sources

### Primary (HIGH confidence)
- [Power Apps Code Apps — Create from scratch](https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/create-an-app-from-scratch) — Vite config, pac code push, deployment steps (updated 2026-03-05)
- [Power Apps Code Apps — Architecture](https://learn.microsoft.com/en-us/power-apps/developer/code-apps/architecture) — runtime model, power.config.json, SDK role (updated 2026-03-05)
- [Power Apps Code Apps — Connect to Dataverse](https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/connect-to-dataverse) — generated service pattern, supported CRUD (updated 2026-03-05)
- [Dataverse WhoAmI Function reference](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/reference/whoami?view=dataverse-latest) — WhoAmI endpoint and response shape (updated 2026-02-06)
- [Dataverse Web API Overview](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/overview) — OData v4, base URL format (updated 2026-01-09)

### Secondary (MEDIUM confidence)
- [Clive Oldridge — Building a Power Apps Code App with Dataverse](https://www.clive-oldridge.com/azure/2025/10/25/building-power-apps-code-app-dataverse.html) — Vite config with base and port, SDK initialize pattern (Oct 2025 blog, verified against official docs)
- [React Router v7 — createHashRouter](https://api.reactrouter.com/v7/functions/react-router.createHashRouter.html) — hash routing API (verified against react-router v6 docs)
- [Inogic — Building Standalone Apps with Power Apps Code Apps](https://www.inogic.com/blog/2025/12/building-standalone-apps-with-power-apps-code-apps-using-dataverse-and-office-365-users-connectors-part-1/) — SDK initialize pattern, connector model (Dec 2025)

### Tertiary (LOW confidence)
- Multiple WebSearch results re: React 18.2.0 SDK requirement — this claim appears in community blogs but is specifically tied to the SDK, not Code Apps hosting in general. Not verified from official MS docs. Treated as LOW confidence.
- Community claim re: Vite 8 beta compatibility — no official Power Apps statement found; inferred from Vite 8 blog re: rolldown-vite plugin compatibility testing.

---

## Metadata

**Confidence breakdown:**
- Vite config (base, port): HIGH — confirmed from official Microsoft docs (2026-03-05)
- pac code push workflow: HIGH — confirmed from official Microsoft docs
- Dataverse WhoAmI endpoint: HIGH — confirmed from official Dataverse reference docs
- Raw fetch() approach: MEDIUM — viable based on architecture understanding; the SDK-generated services are the "official" path. Raw fetch works because Power Apps middleware proxies `/api/data/*`
- HashRouter requirement: HIGH — consistent across official docs and community; Power Apps static hosting confirmed incompatible with BrowserRouter
- React 19 compatibility: MEDIUM — no SDK used so the React 18 constraint doesn't apply; but Power Apps host compatibility with React 19 not explicitly confirmed
- Table schema design: MEDIUM — based on general Dataverse patterns; exact column types and prefix are environment-specific

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable Power Platform docs; Vite 8 beta may change faster)

# Domain Pitfalls

**Domain:** Time tracking app — React + Vite deployed as Power Apps Code App, backed by Dataverse Web API
**Researched:** 2026-03-12
**Confidence:** MEDIUM (Power Apps Code App is a narrow deployment target; training data is limited; Vite 8 beta adds additional uncertainty)

---

## Critical Pitfalls

Mistakes that cause rewrites, data loss, or blocked deployments.

---

### Pitfall 1: Missing `base` in Vite Config for Code App Deployment

**What goes wrong:** `pac code push` hosts the app at a subpath like `/api/codespace/apps/<id>/`. Vite defaults to `base: '/'`, so all asset URLs (`/assets/index.js`) resolve against the domain root and 404. The app loads a blank white screen in production but works fine in `npm run dev`.

**Why it happens:** Developers test locally with `npm run dev` (always root-relative), push to Power Apps, and discover the asset loading failure only after deployment. The mismatch is invisible during development.

**Consequences:** Blocked deployment. Every push produces a non-functional app until fixed. Redeployment cycle wastes time if discovered late.

**Prevention:**
- Set `base: './'` in `vite.config.ts` immediately — before writing any feature code.
- Verify by running `npm run build` and opening `dist/index.html` directly in a browser (file:// protocol). Assets must load.
- Add a deployment smoke test to the Definition of Done for Phase 1.

**Warning signs:**
- White screen in Power Apps after `pac code push`
- Browser console: `Failed to load resource: net::ERR_FAILED` for `/assets/...`
- `dist/index.html` references `/assets/` with leading slash

**Phase:** Must be addressed in Phase 1 (project scaffolding) before any other work.

---

### Pitfall 2: Dataverse Web API Authentication in Code App Context

**What goes wrong:** Developers assume `fetch('/api/data/v9.2/...')` will work because Power Apps handles auth. In reality, the relative URL only resolves correctly if the app is served from the same origin as the Dataverse environment. During `npm run dev` (localhost), there is no auth context — all API calls return 401 or CORS errors.

**Why it happens:** The Power Apps platform injects the user session into the hosting iframe. Direct `fetch()` calls to the Dataverse org URL (`https://<org>.api.crm.dynamics.com/api/data/v9.2/`) require the correct `Authorization` header or must use same-origin relative paths. The mechanism differs from PCF where `context.webAPI` handles auth transparently.

**Consequences:** DataverseService.ts silently fails during local dev, making it impossible to test against real data without deploying. If auth headers are not handled correctly in production, all API calls return 401.

**Prevention:**
- In `DataverseService.ts`, read the org URL from a config constant or environment variable rather than hardcoding.
- For local dev, implement a mock/stub layer so the app can function without real Dataverse access.
- In production (inside Power Apps iframe), use relative API paths `/api/data/v9.2/` — the platform provides the session cookie automatically.
- Do not attempt to implement OAuth token acquisition — let the platform handle it via the hosting context.
- Test the deployed app against Dataverse on first push — do not defer this to "later phases."

**Warning signs:**
- 401 responses from Dataverse in browser network tab
- CORS errors (`Access-Control-Allow-Origin` missing) during local development
- `fetch` works locally when hardcoded with a personal Bearer token but fails in production

**Phase:** Phase 1 (service layer scaffolding). Get one real read call working in production before building features.

---

### Pitfall 3: Timer State Race Condition on Close/Reopen

**What goes wrong:** The timer persists start time in Dataverse. On page load, the app checks for an active timer and "resumes" it by calculating elapsed time. If the PATCH call to save `startTime` is in-flight when the browser closes (user clicks Start then immediately closes the tab), the persisted state may never reach Dataverse. On return, the app finds no active timer and the time is lost.

**Why it happens:** Browser `beforeunload` / `unload` event handlers are unreliable for async operations. `fetch()` calls started in `unload` are frequently cancelled by the browser. Developers assume the optimistic UI matches the saved state.

**Consequences:** Silent data loss — the employee tracked time but it was never saved. Trust-breaking if it happens frequently.

**Prevention:**
- Save timer state to Dataverse synchronously on Start (before updating UI), not after. Use `await` in the start handler.
- Do not use `beforeunload` to flush state — it is not guaranteed.
- On app load, always reconcile UI timer state from Dataverse as the source of truth, not from local state.
- Add a "timer start confirmation" — only show the running timer in UI after the Dataverse write confirms.
- Consider a short debounce (500ms) on start, or show a spinner until the write confirms.

**Warning signs:**
- Timer shows "running" locally but Dataverse has no active timer record
- Users report "I tracked X hours but it disappeared"
- `console.error` logs showing failed PATCH/POST on `visibilitychange` or `beforeunload`

**Phase:** Phase 2 (timer feature). Design the state machine before implementing.

---

### Pitfall 4: Dataverse Column Naming vs OData Property Names

**What goes wrong:** Dataverse table columns have a display name ("Start Time") and a schema name that includes the publisher prefix (`cr123_starttime`). The OData API uses the schema name with prefix. Developers write code against display names or guessed names like `starttime` and get `400 Bad Request` or silent nulls on every API call.

**Why it happens:** The Dataverse maker portal shows display names everywhere. The REST API requires fully-qualified schema names. The publisher prefix is set per environment and is not standardized across orgs.

**Consequences:** Every API call that touches a misnamed column silently fails or returns null. Time entries appear to save but fields are empty. Discovered during integration testing, requiring widespread string-replacement across the codebase.

**Prevention:**
- Define a central `ENTITY_FIELDS` constants file (e.g., `src/constants/dataverseSchema.ts`) before writing any API calls. List every column name, relationship name, and entity set name.
- Verify actual schema names from the Dataverse maker portal (Settings > Customizations > Developer Resources > Entity Metadata) or Power Platform CLI before writing code.
- In `DataverseService.ts`, never use magic strings — always reference the constants file.
- Add integration test that reads back a written record and asserts all fields are non-null.

**Warning signs:**
- Records save without errors but fields are null when read back
- `400 Bad Request` with message `Could not find a property named 'xxx'`
- Working on dev environment but broken in another environment (different publisher prefix)

**Phase:** Phase 1 (Dataverse schema design). Must be done before any service layer code.

---

### Pitfall 5: No `dist/` Base URL Handling for React Router

**What goes wrong:** If the app uses React Router with `BrowserRouter`, navigation works locally but breaks after deployment. Power Apps Code Apps do not support server-side routing — there is no server to redirect `/timesheets` to `index.html`. Refreshing any non-root route returns a 404.

**Why it happens:** `BrowserRouter` relies on HTML5 History API and assumes a server that can handle all paths. The Code App serves only static files.

**Consequences:** Deep links and browser refresh break on any route that is not `/`. Discovered only after deployment.

**Prevention:**
- Use `HashRouter` from `react-router-dom` instead of `BrowserRouter`. Hash routing works without server support: `/#/timesheets` always serves `index.html`.
- Alternatively, stay on a single-page design with no URL routing (tabs/views managed by React state). This avoids the dependency entirely.
- Make this decision in Phase 1 before any navigation is implemented.

**Warning signs:**
- Navigating to a route works, but refreshing that URL produces a blank screen or 404
- Power Apps iframe shows a "page not found" error on direct link

**Phase:** Phase 1 (app shell and routing setup).

---

### Pitfall 6: Vite 8 Beta Instability

**What goes wrong:** The project uses `vite: ^8.0.0-beta.13`. Beta software can introduce breaking changes between minor versions, have undocumented behaviors, and produce builds with subtle bugs that differ from stable releases. `pac code push` requires a clean, reproducible build.

**Why it happens:** The scaffolding was generated with a bleeding-edge Vite version. Beta versions may have plugin compatibility issues with `@vitejs/plugin-react`.

**Consequences:** Build failures that are not reproducible on a different developer machine (different npm cache), or behavior changes between builds that are hard to diagnose.

**Prevention:**
- Pin Vite to an exact version (`"vite": "8.0.0-beta.13"` instead of `"^8.0.0-beta.13"`) in `package.json` to prevent automatic upgrades to a newer beta.
- Alternatively, evaluate downgrading to the latest stable Vite 5.x release. The project does not appear to use any Vite 8-specific features.
- Check `@vitejs/plugin-react` compatibility with the pinned Vite version.
- Commit `package-lock.json` to ensure reproducible installs.

**Warning signs:**
- `npm install` without a lock file installs a different Vite beta version than intended
- Build output differs between developer machines
- Plugin errors in build output mentioning version incompatibility

**Phase:** Phase 1 — resolve before any feature work.

---

## Moderate Pitfalls

---

### Pitfall 7: Timesheet Approval State Machine Implemented with Boolean Flags

**What goes wrong:** The approval workflow (Draft → Submitted → Approved/Rejected) is modeled with two boolean columns (`is_submitted`, `is_approved`) instead of a status enum. Querying for "all timesheets pending approval" requires `is_submitted = true AND is_approved = false` which becomes `is_submitted = true AND is_approved = false AND is_rejected = false` once rejection is added. Logic sprawls across the codebase.

**Why it happens:** Booleans feel simpler at design time. The edge cases (submitted but neither approved nor rejected; rejected and then resubmitted) expose the inadequacy later.

**Consequences:** Complex queries, hard-to-read conditional rendering, and incorrect status displays when a rejected timesheet is resubmitted.

**Prevention:**
- Model timesheet status as a Dataverse Choice (OptionSet) column with values: `Draft (0)`, `Submitted (1)`, `Approved (2)`, `Rejected (3)`.
- In TypeScript, define a `TimesheetStatus` enum mirroring these values.
- All status transitions go through a single function in `DataverseService.ts`.

**Phase:** Phase 1 (Dataverse schema design).

---

### Pitfall 8: Timer Interval Stored in React State Instead of `useRef`

**What goes wrong:** The running timer interval (`setInterval`) is stored in `useState`. When the component re-renders, a new interval ID is created while the old one is never cleared. Multiple intervals run simultaneously, causing the elapsed time counter to increment multiple times per second.

**Why it happens:** Developers unfamiliar with the `useRef`/`useEffect` cleanup pattern reach for `useState` by default.

**Consequences:** Timer display counts too fast; clearing the interval on unmount fails silently; memory leak accumulates over a long session.

**Prevention:**
- Store the interval ID in `useRef<number | null>`.
- Always clear the interval in the `useEffect` cleanup function.
- Abstract timer logic into a dedicated `useTimer` hook with a clear contract.

**Warning signs:**
- Timer increments faster than 1 second per second after a state update
- Browser memory usage grows over time with timer running

**Phase:** Phase 2 (timer implementation).

---

### Pitfall 9: OData `$filter` Queries That Silently Return Wrong Data

**What goes wrong:** Dataverse OData filters on DateTime fields require ISO 8601 format with UTC timezone. Filtering by "today's entries" using a local date string (`2026-03-12`) instead of a UTC datetime range (`2026-03-12T00:00:00Z`) returns incorrect results — especially for users in non-UTC timezones.

**Why it happens:** JavaScript `new Date().toISOString()` returns UTC, but `new Date().toLocaleDateString()` does not. Copy-pasting date filter examples from Stack Overflow often uses local date strings that happen to work in UTC timezones.

**Consequences:** Time entries appear on the wrong day for users not in UTC. Weekly/monthly totals are off by entries that straddle midnight UTC.

**Prevention:**
- Always use UTC datetime ranges for Dataverse filters: `startTime ge 2026-03-12T00:00:00Z and startTime lt 2026-03-13T00:00:00Z`.
- In `DataverseService.ts`, create helper functions `toUtcRangeStart(date: Date)` and `toUtcRangeEnd(date: Date)` rather than constructing filter strings inline.
- Store all datetime values in Dataverse as UTC; convert to local time only in the display layer.

**Warning signs:**
- Users in non-UTC timezones see entries on the wrong day
- Timesheet totals are correct for some users but not others
- Integration tests pass in UTC CI but fail when run locally in a different timezone

**Phase:** Phase 2 (time entry CRUD and timesheet views).

---

### Pitfall 10: Export Features Built with Client-Side Memory Limits

**What goes wrong:** CSV/Excel/PDF exports load ALL time entries for a date range into the browser before generating the file. An admin exporting a full year for a 50-person team retrieves 50 × 250 = 12,500+ records in a single OData query. Dataverse default page size is 5,000 records — the query silently returns a truncated page with no error.

**Why it happens:** Developers write `GET /timeentries?$filter=...` expecting all results. Dataverse OData returns a `@odata.nextLink` for continuation but it is easy to miss if not explicitly handled.

**Consequences:** Exports appear to work but are silently incomplete. Admins make decisions based on partial data.

**Prevention:**
- In `DataverseService.ts`, implement a `fetchAllPages<T>()` utility that follows `@odata.nextLink` until exhausted.
- Use this utility for all export queries — never assume a single request returns all records.
- For large exports, show a progress indicator while pages are being fetched.
- Document the pagination behavior in code comments next to the export functions.

**Warning signs:**
- Export file has exactly 5,000 rows (Dataverse page size — suspiciously round number)
- Export totals do not match dashboard totals
- No error is thrown despite clearly incomplete data

**Phase:** Phase 4 (exports). Address before implementing any export feature.

---

### Pitfall 11: Role Check Done Only in UI, Not in API Calls

**What goes wrong:** Admin-only features (approve timesheets, export anyone's data, team overview) are hidden behind role checks in React components. But the underlying `DataverseService.ts` calls have no role enforcement — a curious employee who inspects network requests can construct the same fetch call and retrieve or modify other employees' data.

**Why it happens:** Role enforcement in the UI feels sufficient ("admins see the button, employees don't"). Server-side enforcement in Dataverse requires configuring table-level security roles in the environment, which feels like "infrastructure" and gets deferred.

**Consequences:** Data exposure. In a timesheet approval app, employees can approve their own timesheets by crafting direct API calls.

**Prevention:**
- Configure Dataverse table security roles to restrict write access on the Timesheets table (e.g., only users with the "Time Tracker Admin" security role can update `status` to Approved).
- Do not rely solely on UI-level role checks for data access control.
- In `DataverseService.ts`, document which calls are restricted to Admin role — even if enforcement is in Dataverse, the intent should be explicit.

**Warning signs:**
- Security roles not configured in Dataverse make environment
- `DataverseService.ts` has no mention of role context
- Any fetch call that works from the app also works from browser DevTools without modification

**Phase:** Phase 1 (Dataverse schema and security setup). Security roles must be configured before user-facing features go live.

---

## Minor Pitfalls

---

### Pitfall 12: `useEffect` with Missing Dependencies Causing Stale Closures in Timer

**What goes wrong:** The timer hook uses `setInterval` inside a `useEffect` with an empty dependency array `[]`. The interval callback closes over the initial values of state variables (e.g., `elapsedSeconds`). After the first second, the callback reads stale state and overwrites the timer with the wrong value.

**Prevention:** Use the functional updater form of `setState` inside interval callbacks (`setElapsed(prev => prev + 1)`) or use `useRef` for values read inside the interval. Enable and respect the `react-hooks/exhaustive-deps` ESLint rule.

**Phase:** Phase 2.

---

### Pitfall 13: Chart Library Bundle Size Bloating Code App Load Time

**What goes wrong:** Adding a full chart library (e.g., Chart.js with all chart types, or Recharts) adds 200-400 KB to the bundle. Power Apps Code Apps are served over the Power Platform CDN but still loaded in an iframe context. A slow initial load degrades UX significantly.

**Prevention:** Use tree-shaking-friendly libraries and import only the chart types needed. Recharts is tree-shakeable. Avoid importing the entire Chart.js bundle — use `chart.js/auto` only if bundle size is not a concern. Measure bundle size with `npm run build -- --report` after adding any chart dependency.

**Phase:** Phase 3 (dashboard charts).

---

### Pitfall 14: Dataverse Relationship Navigation Properties vs Lookup Field Names

**What goes wrong:** When an entity has a lookup to another entity (e.g., TimeEntry has a lookup to Project), the OData property for the related entity ID is `_cr123_projectid_value` (with underscores and `_value` suffix), not `projectid`. Developers write join-style queries using the wrong property name and get null results.

**Prevention:** Use the Dataverse metadata API (`/api/data/v9.2/EntityDefinitions`) or maker portal to verify exact navigation property names. Document them in `src/constants/dataverseSchema.ts`.

**Phase:** Phase 1 (schema design) and Phase 2 (first entities that use lookups).

---

### Pitfall 15: PDF Export Requires a Separate Library with Non-Trivial Bundle Cost

**What goes wrong:** Developers assume PDF generation is as simple as CSV. Libraries like `jsPDF` or `pdfmake` add 500 KB+ to the bundle and require learning a separate layout API. Attempting to use `window.print()` for PDF export produces unstyled output.

**Prevention:** Evaluate whether PDF export can be deferred or replaced with a "print-friendly view" that the user prints via browser. If true PDF is required, implement it last (after CSV and Excel), isolate it behind a dynamic import (`import('jspdf')`), and measure the bundle cost before committing.

**Phase:** Phase 4 (exports). Plan the approach in Phase 1 scope definition.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Phase 1: Vite + deployment setup | Missing `base: './'` causes blank screen after `pac code push` | Set `base: './'` as the very first config change |
| Phase 1: Routing | `BrowserRouter` fails on refresh in static hosting | Use `HashRouter` or state-based navigation |
| Phase 1: Dataverse schema | Boolean flags for approval status | Use OptionSet (Choice) column for `status` |
| Phase 1: Schema naming | Column names guessed instead of verified | Build `dataverseSchema.ts` constants from verified schema before any API code |
| Phase 1: Security | Role enforcement deferred | Configure Dataverse security roles before going live |
| Phase 2: Timer persistence | Write-on-close data loss | Await Dataverse write confirmation before updating UI |
| Phase 2: Timer interval | `setInterval` in `useState` causing drift | Use `useRef` + functional state updater |
| Phase 2: Date filtering | Local date strings in OData filters | Use UTC datetime range helpers in service layer |
| Phase 3: Charts | Oversized chart bundle | Tree-shake imports; measure bundle after adding |
| Phase 4: Exports | Dataverse pagination truncating at 5,000 | Implement `fetchAllPages()` utility first |
| Phase 4: PDF export | Unexpected library complexity and bundle cost | Plan the approach; consider deferring or using print-friendly view |
| All phases: Local dev | API calls fail 401/CORS locally | Implement mock/stub service for local development |

---

## Sources

- Training knowledge: Power Apps Code App (pac code push) hosting behavior — MEDIUM confidence
- Training knowledge: Dataverse Web API OData behavior (pagination, column naming, datetime filters) — MEDIUM confidence (well-documented stable behavior)
- Training knowledge: React hooks patterns (useRef, useEffect, stale closures) — HIGH confidence
- Training knowledge: Vite base path behavior — HIGH confidence (documented in Vite docs)
- Training knowledge: HTML5 History API vs Hash routing in static hosting — HIGH confidence
- Vite 8 beta specifics — LOW confidence (training data predates beta release; pin versions as a precaution)
- Power Apps Code App exact iframe auth mechanism — LOW confidence (narrow deployment target; verify via deployment test in Phase 1)

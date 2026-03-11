# Project Research Summary

**Project:** Time Tracker (Power Apps Code App)
**Domain:** Enterprise time tracking — employee time logging, project tracking, approval workflows, reporting
**Researched:** 2026-03-12
**Confidence:** MEDIUM-HIGH (stack HIGH via official docs; features/pitfalls MEDIUM via training knowledge)

## Executive Summary

This is an enterprise-grade time tracking SPA built with React 19 + TypeScript + Vite, deployed to Power Apps as a Code App via `pac code push`, with Dataverse as the data backend. The established pattern for this deployment target is a strictly layered architecture: all Dataverse I/O is isolated behind a single `DataverseService.ts` module using raw `fetch()` with OData v4 headers, custom hooks own async state per domain, and pages compose hooks and components. Authentication is handled entirely by the Power Apps platform — no MSAL or token management needed in the app. Role-based access (Employee vs Admin) is enforced at both the UI layer and via Dataverse security roles configured in the environment.

The recommended build order is dependency-driven: Dataverse schema and constants first, then the service layer, then user context/role detection, then Project CRUD (required foreign key for all entries), then the timer and time entry form, then timesheets and the approval workflow, then the dashboard, and finally exports. This sequence ensures every feature has its dependencies in place and avoids the common trap of building UI before the data contract is settled. The timer's persistence mechanism — storing `startTime` in Dataverse rather than local state and deriving elapsed time on mount — is a key design decision that must be correct from the start to avoid silent data loss.

The top risks are all Phase 1 concerns: the Vite `base: './'` config must be set before any deployment attempt or the app loads as a blank screen; the `HashRouter` routing decision must be made before navigation is implemented; Dataverse column schema names must be verified and centralized in a constants file before any API code is written; and Dataverse security roles must be configured before features go live. Deferring any of these produces rewrites or data exposure. The single most impactful Phase 1 action is a deployment smoke test with one real Dataverse read call — this validates auth, base path, and schema naming simultaneously.

## Key Findings

### Recommended Stack

The project has React 19.2, TypeScript 5.9, and Vite 8.0.0-beta.13 already installed. The critical missing dependency is `@microsoft/power-apps` (SDK v1.0.4+), which provides `getContext()` for user identity and wraps Dataverse auth. However, research reveals a nuance: the `CLAUDE.md` specification of raw `fetch()` remains valid and is the more directly controlled path. The SDK's generated services live in `src/generated/` and are the officially preferred route for new work, but raw `fetch()` with proper OData headers works and may be simpler for a team that wants full visibility into API calls.

Vite 8 beta is a risk: pin it to an exact version and commit `package-lock.json`. Vitest (not Jest) is the correct test runner for a Vite project — it shares Vite config and is API-compatible with Jest's `describe`/`it`/`expect` surface. Tailwind CSS + Headless UI is recommended for styling over Fluent UI (smaller bundle, more layout control for an internal tool). Recharts handles all required chart types with tree-shakeable imports and clean TypeScript types.

**Core technologies:**
- React 19 + TypeScript: UI framework and type safety — already installed, `createRoot` already used correctly
- Vite 8 beta (pin exact version): build tool — already installed, requires `base: './'` config before first deploy
- `@microsoft/power-apps` SDK: Power Apps context + auth surface — not yet installed, needed for `getContext()`
- Tailwind CSS + Headless UI: styling and accessible form primitives — preferred over Fluent UI for bundle size
- Recharts: dashboard charts — tree-shakeable, declarative React API, covers all required chart types
- Vitest + React Testing Library: testing — Vite-native, API-compatible with Jest interface from CLAUDE.md
- `xlsx` + `jspdf` + `jspdf-autotable`: export libraries — standard browser-side file generation
- React built-in state (`useState`, `useReducer`, `useContext`): no external state manager needed at this scope

### Expected Features

The time tracking domain is mature. All core mechanics are well-understood. The feature set specified in `PROJECT.md` maps cleanly to table stakes and first-tier differentiators — nothing exotic is being asked for.

**Must have (table stakes):**
- Start/stop timer with persistent state — core mechanic; must survive browser close/reopen
- Manual time entry (project, date, hours, description, billable flag) — covers meetings, backdated entries
- Project CRUD — required foreign key for every time entry
- Weekly timesheet view — primary consumption view
- Edit/delete time entries — CRUD correctness, respects approval state
- Billable/non-billable flag on every entry — drives dashboard split and export filtering
- Basic reporting and totals — daily/weekly/monthly aggregations
- Export (CSV, PDF, Excel) — data portability for payroll, invoicing, compliance
- Two-role access model (Employee / Admin) — data scoping and approval gating
- Timesheet submit/approve workflow — Draft → Submitted → Approved/Rejected state machine

**Should have (competitive differentiators):**
- Timer persistence across browser close/reopen — pain point in most web-based trackers; `PROJECT.md` specifies this
- Team overview dashboard for admins — cross-employee aggregations; admin role differentiation
- Billable vs non-billable split chart — prominent visual for client-billing teams
- Daily/weekly trend line chart — productivity pattern visibility
- Time per project pie/bar chart — standard in premium tier products
- PDF export — presentation-ready for clients or management

**Defer (v2+):**
- Monthly timesheet grid — weekly covers most use cases in v1
- Template/recurring entries — marginal gain; add only if user feedback demands it
- Time budgeting / project budget caps — requires new data model, not in current scope
- Manager role (3rd role) — doubles UI branching; Employee + Admin covers v1
- Real-time collaboration / live updates — infrastructure cost not justified

### Architecture Approach

A strictly layered React SPA: `DataverseService.ts` owns all HTTP I/O and OData query construction; custom hooks (`useTimer`, `useTimeEntries`, `useTimesheets`, `useProjects`, `useDashboard`, `useCurrentUser`) own state and orchestrate service calls; page components compose hooks and dumb UI components. The `UserContext` (React Context) provides role identity to all components without prop drilling. The timer is implemented as derived state — only `startTime` is stored in Dataverse; elapsed time is calculated from `Date.now() - startTime` on each display tick using a `useRef`-managed interval. No global state library (Redux, Zustand) is needed.

**Major components:**
1. `src/services/DataverseService.ts` — single HTTP boundary; all OData fetch calls, typed error handling, `fetchAllPages()` pagination utility
2. `src/constants/dataverseSchema.ts` — verified column schema names; prevents magic strings throughout codebase
3. `src/context/UserContext.tsx` — current user + role (Employee/Admin); fetched once on mount, consumed everywhere
4. `src/hooks/useTimer.ts` — start/stop state machine; on-mount active timer reconciliation from Dataverse; `useRef` interval
5. `src/hooks/useTimeEntries.ts` — CRUD scoped to current user; UTC datetime range filters
6. `src/hooks/useTimesheets.ts` — weekly/monthly aggregation; submit/approve/reject workflow via OptionSet status column
7. `src/hooks/useProjects.ts` — Project CRUD, archive flag
8. `src/hooks/useDashboard.ts` — aggregate queries: time per project, trends, team view (admin only)
9. `src/components/` — pure UI components, no direct fetch calls; receive data and callbacks from hooks
10. `src/utils/` — pure functions: date/duration formatting, UTC range helpers, OData filter builders, CSV/XLSX serializers

### Critical Pitfalls

1. **Missing `base: './'` in vite.config.ts** — Vite defaults to `base: '/'`; all assets 404 after `pac code push` because the app is hosted at a subpath. Set this before any other work. Verify by opening `dist/index.html` directly in the browser.

2. **`BrowserRouter` breaks on refresh in static hosting** — Power Apps Code Apps serve only static files; HTML5 History API routing produces 404 on direct links or browser refresh. Use `HashRouter` (or state-based navigation with no URL routing) — decide in Phase 1 before implementing any navigation.

3. **Dataverse column schema names guessed instead of verified** — OData uses publisher-prefixed schema names (`cr_starttime`, not `starttime`). Incorrect names cause silent nulls or `400 Bad Request`. Verify every column name in the maker portal and centralize in `src/constants/dataverseSchema.ts` before writing any service code.

4. **Timer write-on-close data loss** — If the `startTime` POST to Dataverse is in-flight when the browser closes, time is lost silently. Always `await` the Dataverse write before updating UI. Never use `beforeunload` for async state flush.

5. **Role enforcement in UI only, not in Dataverse** — Hiding admin buttons in React is not security. Employees can construct API calls directly from DevTools and approve their own timesheets. Configure Dataverse security roles before any user-facing features go live.

6. **OData `$filter` with local date strings** — DateTime filters require UTC ISO 8601. Local date strings produce incorrect results for users outside UTC. Use `toUtcRangeStart()` / `toUtcRangeEnd()` helper functions in `DataverseService.ts` for all date range filters.

7. **Dataverse pagination silently truncates at 5,000 records** — Export queries and team-overview queries can exceed the default page size. The `@odata.nextLink` continuation token is returned but easy to miss. Implement `fetchAllPages<T>()` in `DataverseService.ts` and use it for all export and aggregate queries.

## Implications for Roadmap

Based on combined research, a 5-phase structure is recommended. Dependencies are the primary ordering constraint — nothing can be built without its foundation.

### Phase 1: Foundation — Vite Config, Schema, Service Layer, App Shell

**Rationale:** Every subsequent phase depends on a working deployment pipeline, correct Dataverse schema names, and a functioning service layer. Discovering deployment or schema issues in Phase 3 causes rewrites. All 4 critical Phase 1 pitfalls must be closed before feature work begins.

**Delivers:** Deployable app shell (blank but functional in Power Apps), verified schema constants, DataverseService with one proven read call, UserContext with role detection, HashRouter/navigation skeleton, Vitest configured.

**Addresses:** Project scaffolding, user authentication context, navigation structure.

**Avoids pitfalls:**
- Pitfall 1: Set `base: './'` as first config change
- Pitfall 2: Choose `HashRouter` before implementing navigation
- Pitfall 3: Verify schema names, build `dataverseSchema.ts` before any API code
- Pitfall 5: Configure Dataverse security roles (Employee / Admin) in environment
- Pitfall 6 (Vite 8 beta): Pin exact version, commit lock file

**Research flag:** Needs phase-level research for the `@microsoft/power-apps` SDK setup and `pac code add-data-source` workflow. The exact `getContext()` integration and generated service location need verification against the deployed environment.

---

### Phase 2: Core Data Entry — Projects CRUD + Timer + Manual Time Entry

**Rationale:** Project CRUD must come before time entries (required foreign key). Timer and manual entry share the same underlying data model — build the model once and reuse. These are the two input paths for all data in the system. No downstream feature (timesheets, dashboard, exports) can be tested without data.

**Delivers:** Ability to create/manage projects; start/stop persistent timer; create/edit/delete manual time entries with project association, date, hours, description, and billable flag.

**Uses from stack:** `useTimer`, `useTimeEntries`, `useProjects` hooks; Tailwind + Headless UI for forms; Dataverse CRUD patterns from ARCHITECTURE.md.

**Implements architecture:** Full hook → DataverseService → Dataverse round-trip proven for CRUD operations.

**Avoids pitfalls:**
- Pitfall 3 (timer race condition): Await Dataverse write before showing running UI
- Pitfall 7 (timer interval in state): Use `useRef` + functional updater
- Pitfall 8 (stale closure): Enable `react-hooks/exhaustive-deps` ESLint rule
- Pitfall 9 (UTC date filters): Use UTC range helpers from service layer

**Research flag:** Standard CRUD patterns — well documented. No additional research phase needed. Reference ARCHITECTURE.md DataverseService pattern directly.

---

### Phase 3: Timesheets + Approval Workflow

**Rationale:** Timesheets aggregate existing time entries (Phase 2 must be complete). The approval workflow is the enterprise accountability layer — it is a differentiator but also gates the meaningful use of the admin role. Building it before the dashboard ensures the dashboard reflects real approved/submitted data.

**Delivers:** Weekly timesheet grid with date navigation; timesheet submission by employees; Admin approval/rejection with reason; approval status displayed correctly (Draft/Submitted/Approved/Rejected).

**Implements architecture:** `useTimesheets` hook, Approvals component (admin-only), `TimesheetStatus` enum mapped to Dataverse OptionSet.

**Avoids pitfalls:**
- Pitfall 6 (boolean flags for status): Use OptionSet/enum, not boolean columns, for timesheet status
- Pitfall 5 (UI-only role enforcement): Dataverse security roles must already be in place (Phase 1)

**Research flag:** Standard patterns — the OptionSet/enum state machine pattern is well-documented. No research phase needed.

---

### Phase 4: Dashboard + Reporting

**Rationale:** Dashboard reads data created in Phases 2-3. Building it late ensures charts display real data during development and testing. Admin team overview requires the approval workflow (Phase 3) to be meaningful.

**Delivers:** Time per project pie/bar chart; daily/weekly trend line; billable vs non-billable split; Admin team overview aggregation.

**Uses from stack:** Recharts (tree-shaken imports); `useDashboard` hook with aggregate OData queries.

**Avoids pitfalls:**
- Pitfall 12 (chart bundle size): Import only required Recharts chart types; measure bundle after adding

**Research flag:** Recharts API is stable and well-documented. OData `$apply` for server-side aggregation may need research if client-side aggregation proves too slow at scale — flag for phase planning.

---

### Phase 5: Exports

**Rationale:** Export is additive — it reads data that already exists, touches no core state, and has no dependents. Building it last means the data model is stable and export queries are accurate. PDF is the most complex export and benefits from being last.

**Delivers:** CSV export (no library, native Blob); Excel export (`xlsx` library); PDF export (`jspdf` + `jspdf-autotable`, dynamic import for bundle isolation); Admin export of any employee's data (role-gated).

**Avoids pitfalls:**
- Pitfall 10 (pagination truncation): Implement `fetchAllPages()` in `DataverseService.ts` before writing any export query
- Pitfall 14 (PDF bundle size): Use dynamic `import('jspdf')` to code-split; evaluate print-friendly view as alternative

**Research flag:** `jspdf-autotable` integration with Vite and dynamic imports may need verification — flag for phase planning if PDF is in scope.

---

### Phase Ordering Rationale

- Schema and service layer first: No feature can be built correctly without verified Dataverse column names and a working fetch boundary. Discovering schema errors in Phase 4 requires fixing strings throughout the codebase.
- Deployment smoke test in Phase 1: Validates auth, `base` path, and schema naming in one step. Prevents discovering blank-screen-in-production in Phase 3.
- Projects before time entries: Hard FK dependency — the time entry form's project dropdown requires existing project records.
- Timer and manual entry together: They share the same `cr_timeentries` model. Building them in the same phase avoids designing the model twice.
- Timesheets before dashboard: Dashboard's approval-workflow charts need timesheet status data to be meaningful.
- Exports last: Purely additive, zero dependencies downstream.

### Research Flags

Phases needing deeper research during planning:
- **Phase 1:** `@microsoft/power-apps` SDK vs raw `fetch()` final decision; `pac code add-data-source` code generation workflow; `getContext()` integration in Vite app; exact auth behavior in Power Apps iframe needs verification via deployment test (LOW confidence from training data alone)
- **Phase 5:** `jspdf-autotable` dynamic import compatibility with Vite 8 beta; evaluate print-friendly view vs true PDF before committing to library

Phases with standard patterns (skip research-phase):
- **Phase 2:** React CRUD patterns with custom hooks are thoroughly documented in ARCHITECTURE.md — implement directly
- **Phase 3:** OptionSet state machine pattern is standard Dataverse — implement directly
- **Phase 4:** Recharts API is stable — reference official Recharts docs directly

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Core stack verified via official Microsoft Learn docs (March 2026). React 19, Vite 8 beta, TypeScript 5.9 confirmed in package.json. SDK recommendation based on current official docs. |
| Features | MEDIUM | Based on training knowledge of Toggl, Clockify, Harvest, Tempo. Feature categorizations reflect 10+ years of domain maturity. No web research tools available during session. PROJECT.md feature list cross-referenced against domain patterns. |
| Architecture | HIGH | DataverseService patterns and OData v4 query shapes verified via official Microsoft docs (updated January-March 2026). Hook-owned state pattern is standard React. |
| Pitfalls | MEDIUM | Vite base path, HashRouter, and React hooks patterns are HIGH confidence (documented, reproducible). Power Apps Code App iframe auth mechanism and Vite 8 beta specifics are LOW-MEDIUM (narrow deployment target, training data predates beta release). |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Power Apps iframe auth exact mechanism:** Training data confidence is LOW for the exact auth behavior inside a Code App iframe. The Phase 1 smoke test (one real Dataverse read call deployed to Power Apps) is the critical validation step. Do not rely on training data alone.
- **`@microsoft/power-apps` SDK vs raw fetch():** `CLAUDE.md` specifies raw `fetch()`. STACK.md recommends the SDK. The team should decide which path to take in Phase 1 — both work, but they require different `DataverseService.ts` implementations. Decision should be documented and consistent.
- **Vite 8 beta breaking changes:** Training data predates the beta. Pin to exact version and monitor for `@vitejs/plugin-react` compatibility issues. If build instability appears, downgrade to Vite 5.x stable before any other debugging.
- **Publisher prefix for custom tables:** The actual publisher prefix used in the Dataverse environment (e.g., `cr_`, `cr123_`) must be verified before writing any schema constants. This cannot be determined from code alone.
- **Dataverse security role configuration:** Research confirms the pattern but cannot verify environment-specific setup. An admin must configure the "Time Tracker Admin" security role in the actual Dataverse environment — this is not an app code concern but a deployment prerequisite.

## Sources

### Primary (HIGH confidence)
- Microsoft Learn: Power Apps code apps overview — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/overview (updated 2026-03-07)
- Microsoft Learn: Code apps architecture — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/architecture (updated 2026-03-05)
- Microsoft Learn: How to connect to Dataverse — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/connect-to-dataverse (updated 2026-03-06)
- Microsoft Learn: Dataverse Web API overview — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/overview (updated 2026-01-09)
- Microsoft Learn: Compose HTTP requests and handle errors — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/compose-http-requests-handle-errors (updated 2026-03-09)
- Microsoft Learn: OData query overview — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/overview (updated 2026-01-09)
- Microsoft Learn: PAC CLI code command group — https://learn.microsoft.com/en-us/power-platform/developer/cli/reference/code (updated 2026-02-25)
- Existing project `package.json` — confirms React 19.2, Vite 8 beta, TypeScript 5.9

### Secondary (MEDIUM confidence)
- Training knowledge of time tracking domain (Toggl, Clockify, Harvest, Tempo, Everhour, Jira) — feature categorizations and domain patterns
- Training knowledge: Dataverse OData pagination, column naming, datetime filter behavior — well-documented stable behavior
- Training knowledge: React hooks patterns (useRef, useEffect, stale closures) — standard React patterns

### Tertiary (LOW confidence)
- Power Apps Code App exact iframe auth mechanism — needs validation via deployment test in Phase 1
- Vite 8 beta specifics — training data predates beta release; verify via pinned version + build tests

---
*Research completed: 2026-03-12*
*Ready for roadmap: yes*

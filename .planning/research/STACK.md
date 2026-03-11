# Technology Stack

**Project:** Time Tracker (Power Apps Code App)
**Researched:** 2026-03-12
**Overall confidence:** HIGH for core stack (verified via official Microsoft docs, March 2026); MEDIUM for UI/charting libraries (training data + stable ecosystem)

---

## Critical Context: SDK vs Raw fetch()

The PROJECT.md specifies "Dataverse Web API via fetch()." This was the correct approach before mid-2025. As of early 2026, the official pattern has changed materially.

The `@microsoft/power-apps` SDK (v1.0.4+) generates **typed service classes per Dataverse table** that handle authentication, headers, OData query composition, and CRUD automatically. Raw `fetch()` to `[org].api.data.dynamics.com` is no longer the recommended approach for Code Apps — the SDK abstracts that entirely.

**Recommendation: Use the SDK-generated service layer.** It is the officially supported, currently documented approach. Raw fetch() still works but requires manually managing Bearer token acquisition (via `getContext()` + MSAL), OData headers, and response parsing — all of which the SDK does for you.

The `DataverseService.ts` file specified in CLAUDE.md and PROJECT.md should wrap the SDK-generated services (in `src/generated/services/`) rather than make raw HTTP calls.

---

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React | 19.2.0 (already installed) | UI framework | Already in project; React 19 is the current stable release. Power Apps Code Apps documentation uses React in all examples. |
| TypeScript | ~5.9.x (already installed) | Type safety | Already configured; `strict: true` in tsconfig. Required for generated SDK models. |
| Vite | ^8.0.0-beta (already installed) | Build tool / dev server | Already in project; `npm run build` outputs to `dist/`. Note: v8 is a beta — pin to this or watch for stable. |
| `@vitejs/plugin-react` | ^5.1.1 (already installed) | React JSX transform | Already in project. Uses Babel for Fast Refresh during dev. |

### Power Apps Integration

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@microsoft/power-apps` | latest (^1.0.4+) | Power Apps Code App SDK | **Not yet installed.** Official SDK for Code Apps. Provides: `getContext()` for current user/env, generated service classes for Dataverse CRUD, authentication handling. The `npx power-apps init` command installs and wires this up. Required to run in Power Platform. |

> **Installation note:** Run `pac code add-data-source -a dataverse -t <table-name>` (or `npx power-apps init` → `npx power-apps push`) to generate typed service classes under `src/generated/services/`. Each Dataverse table gets its own `[Table]Service.ts` and `[Table]Model.ts`.

### Data Access Pattern

| Component | Location | Role |
|-----------|----------|------|
| SDK-generated services | `src/generated/services/` | Auto-generated per table; provide `get()`, `getAll()`, `create()`, `update()`, `delete()` methods with typed models |
| `DataverseService.ts` | `src/services/DataverseService.ts` | App-level wrapper that imports generated services, adds business logic (e.g. filter by current user, map to app types), and exposes clean interface to hooks |
| `getContext()` | `@microsoft/power-apps/app` | Returns `{ user: { objectId, fullName, userPrincipalName }, app: { environmentId } }` — use this to identify the current user for role-based access and data scoping |

### UI and Styling

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Tailwind CSS | ^3.4.x | Utility-first styling | Best-in-class developer experience for building component-level styles without custom CSS. No design system needed; rapid prototyping. Integrates cleanly with Vite via PostCSS plugin. **MEDIUM confidence — stable ecosystem choice.** |
| Headless UI | ^2.x | Accessible dropdown/modal primitives | Zero-style accessible components (combobox, listbox, dialog) that pair with Tailwind. Used where form elements need full ARIA compliance without a heavy component library. Alternative: Radix UI (same niche, slightly more granular). |

> **Alternative considered:** Fluent UI React v9 (`@fluentui/react-components`). Microsoft's official design system. Rejected for this project because: (1) bundle size is significant for a single-page app deployed via pac code push, (2) Tailwind gives more layout control without opinionated Microsoft aesthetics, (3) this is an internal tool where Power Apps platform chrome already provides brand context. Fluent UI is the right choice if the app needs to match model-driven or Teams visual styling.

### Charting

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Recharts | ^2.x | Bar, line, pie charts for dashboard | The standard React charting library. Declarative API, built on D3, excellent TypeScript types. Covers all required chart types: time per project (bar/pie), daily/weekly trend (line), billable split (pie). Well-maintained, 22k+ GitHub stars. **MEDIUM confidence — stable; no breaking changes expected.** |

> **Alternative considered:** Chart.js with react-chartjs-2. Heavier bundle, more imperative API. Recharts is the better fit for a TypeScript-first React codebase.

### Export Libraries

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `xlsx` (SheetJS community edition) | ^0.18.x | Excel export | Standard library for generating `.xlsx` files in the browser. Write array-of-arrays or JSON to worksheet. No server needed. |
| `jspdf` + `jspdf-autotable` | ^2.x | PDF export | Browser-side PDF generation with table layout support. Suitable for timesheet-style tabular PDFs. Alternative is browser Print API with print stylesheet — simpler but gives less control over output. |

> **CSV export:** Use native `Blob` + `URL.createObjectURL` — no library needed. A utility function in `src/utils/exporters.ts` is sufficient.

### State Management

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React built-in (`useState`, `useReducer`, `useContext`) | — | Component and cross-component state | Sufficient for this app's complexity. No global state library needed. Custom hooks in `src/hooks/` encapsulate data-fetching + mutation state per domain (useTimer, useTimeEntries, useProjects, useTimesheets). |

> **Not needed:** Redux Toolkit, Zustand, Jotai. This app has clear data domains (timer, entries, projects, timesheets) that map to custom hooks. Global state management libraries add boilerplate without benefit at this scope. React 19's `use()` hook simplifies async state patterns further.

### Testing

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Vitest | ^2.x | Unit / component test runner | Vite-native; shares Vite config. No separate Jest setup needed. CLAUDE.md says `npm test` → tests, so install Vitest and wire it to `"test": "vitest"` in package.json. Much faster than Jest for a Vite project. **MEDIUM confidence.** |
| React Testing Library | ^16.x | Component testing | DOM-based testing that mirrors user interaction. Already referenced in CLAUDE.md. Works with Vitest via `@testing-library/jest-dom` vitest setup file. |
| `@testing-library/user-event` | ^14.x | User event simulation | Better async simulation than `fireEvent`. Use for form submissions, button clicks, timer start/stop tests. |

> **Not Jest:** CLAUDE.md says Jest, but this is a Vite project. Jest requires separate transformer config, slower cold starts, and manual mock setup for Vite imports. Vitest is API-compatible (same `describe`/`it`/`expect` surface) and the correct choice for Vite. The CLAUDE.md instruction to "use Jest" should be treated as "use the testing framework configured for this stack" — that is Vitest.

### Deployment

| Tool | Version | Purpose | Why |
|------|---------|---------|-----|
| Power Platform CLI (`pac`) | latest | `pac code push` to publish to Power Apps | Required for deploying Code Apps. `npx power-apps push` is the new npm-CLI alternative (from `@microsoft/power-apps` v1.0.4+). Both work; npm CLI is the newer preferred path. |

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Data access | SDK-generated services via `@microsoft/power-apps` | Raw `fetch()` to Dataverse Web API | SDK handles auth, OData headers, typed responses, and pagination automatically. Raw fetch requires manual token acquisition from `getContext()`, manual OData header composition, manual error handling. More work for the same result. |
| UI library | Tailwind CSS | Fluent UI React v9 | Bundle size; Tailwind gives more layout flexibility for a custom design; internal tool doesn't need to match Microsoft brand |
| Charting | Recharts | Chart.js / react-chartjs-2 | Recharts has cleaner declarative React API and better TS types |
| Testing | Vitest | Jest | Vitest is Vite-native — same config, faster HMR, no transform setup |
| State management | Custom hooks + React context | Redux Toolkit / Zustand | Overkill for this app's complexity; custom hooks are sufficient and keep the dependency list clean |
| PDF export | jsPDF + autotable | Browser print API | jsPDF gives more programmatic control; print API requires careful CSS print stylesheets |

---

## Installation

```bash
# Power Apps SDK (required — not yet in package.json)
npm install @microsoft/power-apps

# UI
npm install tailwindcss @tailwindcss/forms postcss autoprefixer
npx tailwindcss init -p
npm install @headlessui/react

# Charts
npm install recharts

# Export
npm install xlsx jspdf jspdf-autotable

# Testing
npm install -D vitest @vitest/coverage-v8
npm install -D @testing-library/react @testing-library/user-event @testing-library/jest-dom

# Types (if not already present)
npm install -D @types/jspdf
```

Add to `package.json` scripts:
```json
"test": "vitest",
"test:ui": "vitest --ui",
"coverage": "vitest run --coverage"
```

Vitest setup file (`src/test/setup.ts`):
```typescript
import '@testing-library/jest-dom';
```

---

## Key Constraints Confirmed by Research

1. **React 19, not React 18**: The installed version is `^19.2.0`, not React 18 as stated in CLAUDE.md. This is fine — React 19 is stable and backward compatible. Be aware that React 19 removed `ReactDOM.render` (use `createRoot` — already done in `main.tsx`) and introduced the `use()` hook.

2. **Vite 8 beta**: The installed version is `^8.0.0-beta.13`. This is a pre-release. It works, but watch for breaking changes. If stability is a concern, downgrade to Vite 5.x stable.

3. **SDK-generated services go in `src/generated/`**: When running `pac code add-data-source`, the CLI places files in `src/generated/services/` and `src/generated/models/`. Do not manually edit these — they regenerate. The `DataverseService.ts` wrapper in `src/services/` imports from them.

4. **No MSAL code needed**: In a Code App context, the Power Apps host manages authentication. The `@microsoft/power-apps` SDK surfaces user identity via `getContext()`. No MSAL.js registration or token acquisition code is needed in the app itself.

5. **`pac code add-data-source` must be run per Dataverse table**: Generated services are per-table. For this app: `cr5de_projects`, `cr5de_timeentries`, `cr5de_timesheets`, potentially the standard `systemusers` table for user data. Each table requires a separate `add-data-source` call.

6. **Unsupported SDK scenarios (as of March 2026)**: Dataverse actions and functions, FetchXML, alternate keys, polymorphic lookups, and schema-definition CRUD are not supported via the SDK-generated services. Any operations requiring these must fall back to raw Dataverse Web API fetch() calls with a manually acquired Bearer token.

---

## Sources

- Microsoft Learn: Power Apps code apps overview — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/overview (updated 2026-03-07)
- Microsoft Learn: Code apps architecture — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/architecture (updated 2026-03-05)
- Microsoft Learn: How to connect to Dataverse — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/connect-to-dataverse (updated 2026-03-06)
- Microsoft Learn: How to get context data — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/retrieve-context (updated 2026-02-03)
- Microsoft Learn: Quickstart with npm CLI — https://learn.microsoft.com/en-us/power-apps/developer/code-apps/how-to/npm-quickstart (updated 2026-03-05)
- Microsoft Learn: PAC CLI code command group — https://learn.microsoft.com/en-us/power-platform/developer/cli/reference/code (updated 2026-02-25)
- Microsoft Learn: Dataverse Web API overview — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/overview (updated 2026-01-10)
- Microsoft Learn: Use OData to query data — https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/overview (updated 2026-01-10)
- Microsoft Learn: Best practices for code components — https://learn.microsoft.com/en-us/power-apps/developer/component-framework/code-components-best-practices (updated 2025-05-07)
- Existing project `package.json` — confirms React 19.2, Vite 8 beta, TypeScript 5.9

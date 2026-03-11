# Architecture

**Analysis Date:** 2026-03-12

## Pattern Overview

**Overall:** Vite-based Single Page Application (SPA)

**Key Characteristics:**
- React 18 with TypeScript for frontend
- Client-side rendering with Vite module bundler
- Entry point: `src/main.tsx` renders React root into DOM
- Designed for Power Apps Code App deployment (Dataverse integration)
- Strict TypeScript compilation with full strict mode enabled
- ESLint + React plugin configuration for code quality

## Layers

**Presentation Layer:**
- Purpose: React components and UI rendering
- Location: `src/` (currently `src/App.tsx`)
- Contains: React functional components, JSX markup, styling
- Depends on: React, React DOM, styling modules
- Used by: Vite dev server and browser at runtime

**Services Layer:**
- Purpose: Dataverse API integration and data access
- Location: `src/services/` (planned per CLAUDE.md)
- Contains: DataverseService.ts with Web API fetch calls
- Depends on: Dataverse Web API, authentication context
- Used by: Components via custom hooks

**State Management Layer:**
- Purpose: Custom React hooks for state and side effects
- Location: `src/hooks/` (planned per CLAUDE.md)
- Contains: useContacts, useTimeEntries and similar hooks
- Depends on: React hooks (useState, useEffect, etc.), services
- Used by: Components

**Data Types Layer:**
- Purpose: TypeScript type definitions
- Location: `src/types/` (planned per CLAUDE.md)
- Contains: Contact, TimeEntry, Project interfaces
- Depends on: None (pure TypeScript)
- Used by: All other layers

**Utilities Layer:**
- Purpose: Formatting, validation, helper functions
- Location: `src/utils/` (planned per CLAUDE.md)
- Contains: formatters.ts and other utility modules
- Depends on: None (pure JavaScript/TypeScript)
- Used by: Components and services

## Data Flow

**User Interaction Flow:**

1. User interacts with React component in browser
2. Component calls custom hook (e.g., useContacts)
3. Hook dispatches action or calls service method
4. Service makes fetch() call to Dataverse Web API
5. API response is processed and state is updated
6. Component re-renders with new data

**Authentication Flow:**

- Power Apps Code App provides authentication context
- Use Dataverse Web API headers for authenticated requests
- No explicit login needed (leverages Power Apps identity)

**State Management:**

- React local state via useState in components
- Custom hooks encapsulate related state and side effects
- No external state management (Redux, Zustand, etc.)
- Props drilling for data passing between components

## Key Abstractions

**DataverseService:**
- Purpose: Single point of contact for all Dataverse Web API calls
- Examples: `src/services/DataverseService.ts`
- Pattern: Service class or function collection with async methods
- All network calls must go through this module (per CLAUDE.md)

**Custom Hooks:**
- Purpose: Reusable stateful logic for data fetching and management
- Examples: `src/hooks/useContacts.ts`, `src/hooks/useTimeEntries.ts`
- Pattern: useX naming convention, return state and methods as tuple or object
- Encapsulates fetch logic, error handling, loading states

**React Components:**
- Purpose: Presentational and container components
- Examples: `src/components/ContactCard.tsx`, `src/components/SearchBar.tsx`
- Pattern: Functional components with hooks
- Accept data and callbacks as props, render UI

## Entry Points

**Application Root:**
- Location: `src/main.tsx`
- Triggers: Browser loads index.html script tag pointing to main.tsx
- Responsibilities: Initialize React root, render App component into div#root

**HTML Host:**
- Location: `index.html`
- Triggers: Initial page load in browser
- Responsibilities: Define document structure, load Vite client script, mount React app to div#root

**Vite Config:**
- Location: `vite.config.ts`
- Triggers: npm run dev or npm run build commands
- Responsibilities: Configure Vite build tool, enable React plugin, define output

## Error Handling

**Strategy:** Async/await with try-catch blocks

**Patterns:**
- Services throw or return error objects on failed API calls
- Hooks catch errors and store in component state (e.g., error, loading)
- Components display error UI or toast notifications
- TypeScript strict mode prevents undefined/null without explicit handling

## Cross-Cutting Concerns

**Logging:** No logging framework currently configured; use console methods during development

**Validation:** TypeScript strict types provide compile-time validation; runtime validation at service layer before API calls

**Authentication:** Handled implicitly by Power Apps runtime; Dataverse API calls must include auth headers from Power Apps context

---

*Architecture analysis: 2026-03-12*

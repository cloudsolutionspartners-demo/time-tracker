# Codebase Structure

**Analysis Date:** 2026-03-12

## Directory Layout

```
time-tracker/
├── src/                    # Application source code
│   ├── main.tsx           # React root entry point
│   ├── App.tsx            # Root App component
│   ├── App.css            # Global app styles
│   ├── index.css          # Global styles
│   ├── assets/            # Static assets (SVGs, images)
│   ├── components/        # React components (planned)
│   ├── services/          # Dataverse API integration (planned)
│   ├── hooks/             # Custom React hooks (planned)
│   ├── types/             # TypeScript type definitions (planned)
│   └── utils/             # Utility functions (planned)
├── public/                # Static files served as-is
│   └── vite.svg          # Vite logo asset
├── index.html            # HTML template
├── vite.config.ts        # Vite configuration
├── tsconfig.json         # TypeScript root config
├── tsconfig.app.json     # TypeScript app compilation config
├── tsconfig.node.json    # TypeScript Vite/Node config
├── eslint.config.js      # ESLint configuration
├── package.json          # Dependencies and scripts
└── package-lock.json     # Locked dependency versions
```

## Directory Purposes

**src/:**
- Purpose: All application source code
- Contains: React components, TypeScript, styles, types, services, utilities
- Key files: `main.tsx` (entry), `App.tsx` (root component)

**src/components/ (planned):**
- Purpose: Reusable React UI components
- Contains: ContactCard.tsx, ContactList.tsx, ContactForm.tsx, SearchBar.tsx, etc.
- Create new component file for each logical UI unit

**src/services/ (planned):**
- Purpose: External API and Dataverse integration
- Contains: DataverseService.ts with all fetch calls
- All Dataverse Web API calls must go through this module

**src/hooks/ (planned):**
- Purpose: Custom React hooks for state and side effects
- Contains: useContacts.ts, useTimeEntries.ts, useProjects.ts, etc.
- Encapsulate data fetching, loading, error, and state management

**src/types/ (planned):**
- Purpose: Shared TypeScript type definitions
- Contains: Contact.ts, TimeEntry.ts, Project.ts, etc.
- Define interfaces for all data models

**src/utils/ (planned):**
- Purpose: Helper functions and utilities
- Contains: formatters.ts, validators.ts, helpers.ts, etc.
- Pure functions for formatting, validation, calculation

**public/:**
- Purpose: Static assets served without processing
- Contains: images, fonts, icons that don't need bundling
- Files here are copied as-is to dist/ during build

## Key File Locations

**Entry Points:**
- `index.html`: HTML template; Vite injects script tag here
- `src/main.tsx`: React root initialization and DOM mount
- `src/App.tsx`: Root component (currently template, replace with real app)

**Configuration:**
- `vite.config.ts`: Vite build tool configuration with React plugin
- `tsconfig.json`: TypeScript root config; references app and node configs
- `tsconfig.app.json`: TypeScript compiler for src/ with strict mode
- `tsconfig.node.json`: TypeScript compiler for vite.config.ts and build scripts
- `eslint.config.js`: ESLint rules (JS, TypeScript, React, React hooks, React refresh)
- `package.json`: Dependencies, scripts, project metadata

**Core Logic:**
- `src/services/DataverseService.ts`: All Dataverse Web API calls (to be created)
- `src/hooks/`: Custom hooks for data access and state (to be created)
- `src/components/`: React UI components (to be created)

**Styling:**
- `src/index.css`: Global styles applied to entire app
- `src/App.css`: App-scoped styles
- Component-level CSS can be colocated with .tsx files

## Naming Conventions

**Files:**
- Component files: PascalCase with .tsx extension (e.g., `ContactCard.tsx`)
- Hook files: camelCase with .tsx or .ts extension (e.g., `useContacts.ts`)
- Service files: camelCase with .ts extension (e.g., `DataverseService.ts`)
- Type files: PascalCase with .ts extension (e.g., `Contact.ts`)
- Utility files: camelCase with .ts extension (e.g., `formatters.ts`)
- Style files: Match component name with .css extension (e.g., `ContactCard.css`)

**Directories:**
- Component containers: lowercase plural (e.g., `components/`, `hooks/`, `services/`)
- Page directories: PascalCase if nested (e.g., `pages/Dashboard/`)

## Where to Add New Code

**New Component:**
- Location: `src/components/ComponentName.tsx`
- Create sibling style file: `src/components/ComponentName.css` (optional)
- Export as default: `export default ComponentName`
- Use React functional component syntax with hooks

**New Custom Hook:**
- Location: `src/hooks/useFeatureName.ts`
- Export as named export: `export const useFeatureName = () => { ... }`
- Return state and methods as object or tuple
- Call DataverseService methods for data access

**New Service Method:**
- Location: Add method to `src/services/DataverseService.ts`
- Use fetch() with Dataverse Web API endpoint
- Handle authentication headers (provided by Power Apps)
- Return typed response or throw error
- All network calls must live here

**New Type:**
- Location: `src/types/EntityName.ts`
- Export interface with all required properties
- Use consistent naming: Contact, TimeEntry, Project, etc.

**New Utility:**
- Location: `src/utils/functionName.ts`
- Export as named export or default
- Keep functions pure (no side effects)
- Include unit tests in `src/utils/__tests__/functionName.test.ts`

## Special Directories

**node_modules/:**
- Purpose: Installed npm packages
- Generated: Yes (created by npm install)
- Committed: No (excluded in .gitignore)
- Contains: React, Vite, ESLint, TypeScript, and dependencies

**dist/:**
- Purpose: Production build output
- Generated: Yes (created by npm run build)
- Committed: No (excluded in .gitignore)
- Output of Vite bundler; deployed to Power Apps

**public/:**
- Purpose: Static assets copied to build output
- Generated: No
- Committed: Yes (contains Vite logo)
- Files served as root-relative paths (e.g., /vite.svg)

---

*Structure analysis: 2026-03-12*

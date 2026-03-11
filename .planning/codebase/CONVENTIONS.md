# Coding Conventions

**Analysis Date:** 2026-03-12

## Naming Patterns

**Files:**
- Component files use PascalCase: `App.tsx`, `main.tsx`
- Asset files use lowercase with hyphen separators: `react.svg`
- CSS files match their component name: `App.css`, `index.css`

**Functions:**
- React components are uppercase PascalCase: `function App() { }`
- State setters follow React convention: `setCount`, `setVariable`

**Variables:**
- State variables use camelCase: `count`
- Constants use camelCase: `viteLogo`, `reactLogo`

**Types:**
- React component types are inferred (no explicit type annotations in examples)
- TypeScript strict mode enabled

## Code Style

**Formatting:**
- No explicit Prettier configuration present (using defaults)
- Vite default ESLint setup with no custom formatting config

**Linting:**
- ESLint 9.39.1 configured via `eslint.config.js` (flat config format)
- Rules applied:
  - `@eslint/js.configs.recommended` - ESLint recommended rules
  - `typescript-eslint.configs.recommended` - TypeScript specific rules
  - `react-hooks.configs.flat.recommended` - React Hooks linting
  - `react-refresh.configs.vite` - Vite React refresh rules

## Import Organization

**Order:**
1. React and React DOM imports (third-party libraries)
2. Local asset imports
3. Style imports (CSS files)
4. Local component imports

**Example from `src/main.tsx`:**
```typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
```

**Path Aliases:**
- No path aliases configured - all imports use relative paths

## Error Handling

**Patterns:**
- Not explicitly demonstrated in current codebase (minimal source)
- TypeScript strict mode (`"strict": true`) enforces type safety
- Non-null assertion operator used where needed: `document.getElementById('root')!`

## Logging

**Framework:** Not implemented

**Patterns:**
- No logging framework configured or demonstrated

## Comments

**When to Comment:**
- Not extensively demonstrated in current code
- Self-documenting code preferred (as per React best practices)

**JSDoc/TSDoc:**
- Not currently used in codebase

## Function Design

**Size:** Not established

**Parameters:**
- Arrow functions for event handlers: `() => setCount((count) => count + 1)`
- Single expression bodies preferred where possible

**Return Values:**
- JSX elements returned directly from components
- React component return type implicit

## Module Design

**Exports:**
- Default exports for main components: `export default App`
- No barrel files or re-export patterns in current codebase

**Barrel Files:**
- Not applicable to current structure (only 2 TypeScript files)

---

*Convention analysis: 2026-03-12*

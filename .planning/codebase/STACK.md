# Technology Stack

**Analysis Date:** 2026-03-12

## Languages

**Primary:**
- TypeScript 5.9.3 - Application logic, React components, configuration
- JavaScript (ES2022) - Build configuration, dev scripts

**Secondary:**
- HTML5 - Document structure (index.html)
- CSS3 - Styling (src/App.css, src/index.css)

## Runtime

**Environment:**
- Node.js - Development and build environment
- Browser - Runtime environment for Power Apps Code App

**Package Manager:**
- npm - Manages dependencies and build scripts
- Lockfile: package-lock.json (present)

## Frameworks

**Core:**
- React 19.2.0 - UI framework for building components
- React DOM 19.2.0 - React rendering to web

**Build/Dev:**
- Vite 8.0.0-beta.13 - Development server and build tool
- @vitejs/plugin-react 5.1.1 - Vite plugin for React Fast Refresh

## Key Dependencies

**Critical:**
- react (^19.2.0) - Foundation for UI components and state management
- react-dom (^19.2.0) - React DOM rendering in browser

**Build & Development:**
- typescript (^5.9.3) - Type checking and compilation
- vite (^8.0.0-beta.13) - Dev server and bundler
- @vitejs/plugin-react (^5.1.1) - Vite React integration

**Code Quality:**
- eslint (^9.39.1) - JavaScript/TypeScript linter
- @eslint/js (^9.39.1) - ESLint JavaScript configuration
- typescript-eslint (^8.48.0) - TypeScript support for ESLint
- eslint-plugin-react-hooks (^7.0.1) - ESLint rules for React Hooks
- eslint-plugin-react-refresh (^0.4.24) - ESLint rules for Vite React Refresh

**Type Definitions:**
- @types/react (^19.2.7) - TypeScript types for React
- @types/react-dom (^19.2.3) - TypeScript types for React DOM
- @types/node (^24.10.1) - TypeScript types for Node.js
- globals (^16.5.0) - Global variable definitions for different environments

## Configuration

**Build Configuration:**
- Vite config: `vite.config.ts`
- TypeScript config: `tsconfig.json` (references tsconfig.app.json and tsconfig.node.json)
- ESLint config: `eslint.config.js` (flat config format)

**TypeScript Compiler Options:**
- Target: ES2022
- Module: ESNext
- JSX: react-jsx (automatic JSX runtime)
- Strict mode: Enabled
- Module resolution: bundler

**Environment:**
- Node modules are installed (node_modules/ directory present)
- No environment variables files detected (.env files not present)

## Platform Requirements

**Development:**
- Node.js (version not explicitly specified in .nvmrc or package.json, inferred from dependencies)
- npm package manager
- Terminal/CLI for running build scripts

**Production:**
- Power Apps Code App deployment target
- Modern browser with ES2022 support (due to tsconfig target)
- Dataverse Web API access (via fetch API, documented in CLAUDE.md)

## Build & Development Scripts

**Available Commands:**
- `npm run dev` - Start Vite development server with HMR
- `npm run build` - Compile TypeScript and build with Vite (outputs to dist/)
- `npm run lint` - Run ESLint on codebase
- `npm run preview` - Preview production build locally

## Target Environment

**Deployment:**
- Power Apps Code App (deployed via pac code push command)
- Not a PCF (Power Apps Component Framework) component
- Single-page application (SPA) with index.html as entry point

---

*Stack analysis: 2026-03-12*

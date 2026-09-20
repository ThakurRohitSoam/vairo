# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## Project Overview

**Vairo AI** — AI-powered custom print-on-demand platform. Single-page React app (no backend yet; `backend/` is empty). Hosted on Google AI Studio (deployed to Cloud Run).

## Commands

All commands must be run from the `frontend/` directory (not the repo root):

```bash
cd frontend
bun run dev       # Start dev server at http://localhost:3000 (0.0.0.0)
bun run build     # Production build
bun run lint      # TypeScript type-check only (tsc --noEmit); no ESLint configured
bun run clean     # Remove dist/ and server.js
```

**No test framework is set up.** There are no test files in the project.

**Package manager:** `bun` (lockfile is `bun.lock`). `npm` also works.

## Environment Variables

Copy `.env.example` to `.env.local` (Vite convention) and set:
- `GEMINI_API_KEY` — required for Gemini API calls; injected automatically by AI Studio at runtime
- `APP_URL` — auto-injected by AI Studio's Cloud Run deployment

**HMR behaviour:** Vite HMR is disabled when `DISABLE_HMR=true` (also disables file watching). Don't modify these env checks in `vite.config.ts`.

## Architecture

State lives exclusively in `App.tsx` and is passed down as props — no state management library. Navigation is a `WorkspaceType` string union (see [`src/types.ts`](frontend/src/types.ts)).

```
App.tsx  →  Sidebar (navigation)
         →  Header (global toolbar)
         →  <View> (one of 7 views, conditionally rendered inline)
         →  Modals (Cart, Checkout, PrintReady, Search, Notifications, Share)
```

**Workspace routing:** rendered with plain conditionals (`currentWorkspace === 'ai-studio' && <AIStudioView />`), not React Router.

**Artwork cross-view flow:** `activeArtworkUrl` + `activeDesignTitle` in `App.tsx` are the shared state bridging AI Studio → Customization Studio → 3D Lab. Pass via `onApplyArtworkToStudio(url, title)` callback.

## Code Style

- **TypeScript strict-ish:** `noEmit: true`, `isolatedModules: true`, `allowImportingTsExtensions: true`. No `strict: true` flag — avoid adding it.
- **Tailwind v4** via `@tailwindcss/vite` plugin. Custom design tokens are in [`src/index.css`](frontend/src/index.css) under `@theme {}` (Material Design surface/color system). Use these tokens (`text-on-surface`, `bg-surface-container`, `text-primary`, etc.) for new UI rather than arbitrary slate/blue shades.
- **Fonts** loaded from Google Fonts in `index.html`: `Inter` (body, `font-sans`), `Plus Jakarta Sans` (display, `font-display`), `JetBrains Mono` (code/mono, `font-mono`).
- **Icons:** `lucide-react` only. Import named icons individually (not default imports).
- **Animation:** `framer-motion` / `motion` package is installed; use for any motion work.
- Component files export named exports (`export const Foo: React.FC<FooProps>`), not default exports (except `App.tsx`).
- Props interfaces are defined inline above each component, named `<Component>Props`.

## Data & Types

- All mock/static data lives in [`src/data/mockData.ts`](frontend/src/data/mockData.ts) — single source of truth for products, kanban jobs, saved designs, brand image URLs, etc.
- All shared types are in [`src/types.ts`](frontend/src/types.ts). Add new shared types there.
- Product images and artwork are `lh3.googleusercontent.com/aida-public/…` URLs (Google-hosted); don't replace with local files.
- `COLORWAYS` is the canonical shared palette array used across products. Per-product `colors` arrays are usually slices of `COLORWAYS` or custom subsets.
- `CartItem` has duplicated optional fields (`color`/`variantColor`, `colorHex`/`variantHex`, `thumbnailUrl`/`customThumbnailUrl`) — this is intentional legacy; don't clean them up unless asked.

## Path Alias

`@` resolves to `frontend/` root (configured in both `vite.config.ts` and `tsconfig.json`). Use `@/src/…` for absolute imports if needed.

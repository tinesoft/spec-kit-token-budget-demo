# Implementation Plan: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Date**: 2026-05-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-photo-album-organizer/spec.md`

## Summary

Build a local single-user web application for organizing photos into named, date-stamped albums. Albums are displayed on a main page grouped by year and can be reordered via drag and drop; photos within each album are displayed in a tile grid with drag-and-drop reordering and a full-screen lightbox on click. Images remain on the local filesystem — the app stores only metadata in a local SQLite database.

**Technical approach**: Vite SPA frontend (vanilla HTML/CSS/JS) + Node.js Express backend + `better-sqlite3`. Native HTML5 Drag and Drop API with keyboard fallback. Hash-based client-side routing. No UI framework; no cloud services.

## Technical Context

**Language/Version**: JavaScript (ES2022+), Node.js 20 LTS

**Primary Dependencies**:
- `express` — HTTP server, routing, static file serving
- `better-sqlite3` — synchronous SQLite bindings, zero sub-deps
- `vite` — frontend build + dev server with API proxy
- `vitest` — unit test runner (Vite-native)
- `@playwright/test` — E2E / integration tests

**Storage**: SQLite (`data/albums.db`) via `better-sqlite3`. Photo files remain on the user's local filesystem; `file_path` column stores absolute paths.

**Testing**: Vitest (unit: pure functions, API client, router) + Playwright (E2E: full user flows)

**Target Platform**: Desktop web browser (768px – 2560px viewport). Node.js 20 LTS for the backend process.

**Project Type**: Local web application (SPA frontend + Express REST API backend)

**Performance Goals**:
- Main page album load: < 2 seconds (SC-001)
- Drag-and-drop reorder visual confirmation: < 300 ms (SC-002)
- Single photo upload (add path + DB write): < 5 seconds (SC-003/004)

**Constraints**:
- No external services, no cloud storage, no authentication
- Offline-capable (fully local)
- Bundle size increases > 10 KB (gzipped) per PR require justification (constitution Gate 4)

**Scale/Scope**: Single user; assumed upper bound ~500 albums, ~50,000 photos. No pagination for v1.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Principle | Status | Notes |
|------|-----------|--------|-------|
| Gate 1 — Code Quality | ESLint + Prettier configured; single-responsibility modules; no dead code | **PASS** | Vanilla JS + minimal deps naturally limits complexity. ESLint + Prettier added to dev dependencies. |
| Gate 2 — Testing Standards | 80% line coverage; Vitest unit + Playwright E2E; test-first approach | **PASS** | Vitest covers pure functions; Playwright covers all 5 user stories end-to-end. Tasks must include test tasks alongside implementation tasks. |
| Gate 3 — UX Consistency | WCAG 2.1 AA; loading/error/empty states defined; no regression | **PASS** ⚠️ | Native HTML5 DnD is not keyboard-accessible. **Required mitigation**: keyboard fallback for reordering (Arrow keys + Enter/Space/Escape) must be implemented alongside DnD. Lightbox must trap focus and respond to Escape. Empty album state handled (placeholder cover). |
| Gate 4 — Performance | Page load < 2s; API < 500ms p95; bundle size justified | **PASS** | Vanilla JS keeps bundle minimal. SQLite synchronous queries are fast. SC-001/002 align with constitution budgets. |

**Post-design re-check**: All gates pass. Accessibility mitigation for DnD is a hard requirement, not an optional enhancement.

## Project Structure

### Documentation (this feature)

```text
specs/001-photo-album-organizer/
├── plan.md              # This file
├── research.md          # Phase 0: technology decisions
├── data-model.md        # Phase 1: SQLite schema + entity relationships
├── quickstart.md        # Phase 1: setup and run guide
├── contracts/
│   └── api.md           # Phase 1: REST API contract
└── tasks.md             # Phase 2: implementation tasks (created by /speckit-tasks)
```

### Source Code (repository root)

```text
index.html                  # Vite entry point
vite.config.js              # Dev proxy (/api → :3000) + build output (dist/)
package.json
.eslintrc.js
.prettierrc
data/
└── albums.db               # SQLite database (auto-created; gitignored)
server/
├── index.js                # Express server: mounts routes, serves dist/
├── db.js                   # better-sqlite3 init + schema migration on startup
└── routes/
    ├── albums.js           # GET/POST/PATCH/DELETE /api/albums/*
    └── photos.js           # /api/albums/:id/photos, /api/photos/:id, /api/images/:id
src/
├── main.js                 # App bootstrap: router init, initial render
├── style.css               # Global styles: CSS custom properties, resets, grid layout
├── pages/
│   ├── home.js             # Main page: date-grouped album cards + DnD reorder
│   └── album.js            # Album detail: photo tile grid + DnD reorder + lightbox trigger
├── components/
│   ├── album-card.js       # Album card factory + edit/delete event binding
│   ├── photo-tile.js       # Photo tile factory + delete event binding
│   ├── lightbox.js         # Full-screen overlay: open/close/prev/next/keyboard nav
│   └── modal.js            # Create/edit album modal: name + date inputs + validation
└── lib/
    ├── router.js           # Hash-based router: register routes, navigate, listen
    ├── api.js              # Fetch wrapper: all /api/* calls + error normalisation
    └── drag-drop.js        # Reusable DnD controller + keyboard fallback
tests/
├── unit/                   # Vitest: router, api, drag-drop utilities, data transforms
└── e2e/                    # Playwright: full flows for each of the 5 user stories
dist/                       # Vite build output (gitignored)
```

**Structure Decision**: Single-project web application layout. Backend (`server/`) and frontend (`src/`) coexist in one repo. Vite proxies API calls in development; Express serves the built `dist/` in production. No monorepo tooling needed.

## Complexity Tracking

> No constitution violations requiring justification. All gates pass with the chosen approach.

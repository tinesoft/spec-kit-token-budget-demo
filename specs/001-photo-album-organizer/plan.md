# Implementation Plan: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Date**: 2026-05-23 | **Spec**: [spec.md](./spec.md)

## Summary

Local single-user web app for organizing photos into dated albums. Albums on main page grouped by year, drag-and-drop reorderable. Within each album: tile grid, drag-and-drop photo reordering, full-screen lightbox. Images stay on local filesystem — only metadata in SQLite.

**Stack**: Vite SPA (vanilla HTML/CSS/JS) + Express backend + `better-sqlite3`. Native HTML5 DnD + keyboard fallback. Hash-based routing. No UI framework; no cloud.

## Technical Context

**Language/Version**: JavaScript ES2022+, Node.js 20 LTS

**Primary Dependencies**:
- `express` — HTTP server, routing, static file serving
- `better-sqlite3` — synchronous SQLite, zero sub-deps
- `vite` — frontend build + dev proxy
- `vitest` — unit tests (Vite-native)
- `@playwright/test` — E2E / integration tests

**Storage**: SQLite (`data/albums.db`). Photo files stay on local filesystem; `file_path` stores absolute paths.

**Testing**: Vitest (unit: pure functions, router, API client) + Playwright (E2E: all 5 user stories)

**Target Platform**: Desktop browser (768px–2560px). Node.js 20 LTS backend.

**Project Type**: Local web application — SPA frontend + Express REST API

**Performance Goals**: Main page load < 2s (SC-001); DnD reorder < 300ms (SC-002); photo add < 5s (SC-004)

**Constraints**: No external services, no auth, offline-capable. Bundle increases > 10 KB gzipped require justification.

**Scale/Scope**: Single user; ~500 albums, ~50,000 photos upper bound. No pagination for v1.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Principle | Status | Notes |
|------|-----------|--------|-------|
| Gate 1 — Code Quality | ESLint + Prettier; single-responsibility modules; no dead code | **PASS** | Vanilla JS + minimal deps naturally limits complexity. ESLint + Prettier in devDeps. |
| Gate 2 — Testing Standards | 80% coverage; test-first; Vitest unit + Playwright E2E | **PASS** | Vitest for pure functions; Playwright for all 5 user stories end-to-end. Test tasks alongside impl tasks. |
| Gate 3 — UX Consistency | WCAG 2.1 AA; loading/error/empty states; no regression | **PASS ⚠️** | Native HTML5 DnD is not keyboard-accessible. **Required**: keyboard fallback (Arrow+Enter/Space/Escape) for both album and photo reordering. Lightbox must trap focus and respond to Escape. Empty album state: placeholder cover. |
| Gate 4 — Performance | Load < 2s; API < 500ms p95; bundle justified | **PASS** | Vanilla JS keeps bundle minimal. Synchronous SQLite is fast. SC-001/002 align with constitution budgets. |

**Post-design re-check**: All gates pass. Keyboard fallback for DnD is a hard requirement.

## Project Structure

### Documentation (this feature)

```text
specs/001-photo-album-organizer/
├── plan.md              # This file
├── research.md          # Phase 0: technology decisions
├── data-model.md        # Phase 1: SQLite schema
├── quickstart.md        # Phase 1: setup guide
├── contracts/
│   └── api.md           # Phase 1: REST API contract
└── tasks.md             # Phase 2: tasks (created by /speckit-tasks)
```

### Source Code (repository root)

```text
index.html                  # Vite entry point
vite.config.js              # Dev proxy (/api → :3000) + build to dist/
package.json
.eslintrc.js
.prettierrc
data/
└── albums.db               # SQLite database (auto-created; gitignored)
server/
├── index.js                # Express entry: mount routes, serve dist/
├── db.js                   # better-sqlite3 init + schema migration
└── routes/
    ├── albums.js           # GET/POST/PATCH/DELETE /api/albums/*
    └── photos.js           # /api/albums/:id/photos, /api/photos/:id, /api/images/:id
src/
├── main.js                 # Bootstrap: router init, initial render
├── style.css               # Global styles: CSS variables, resets, grid
├── pages/
│   ├── home.js             # Main page: date-grouped album cards + DnD
│   └── album.js            # Album detail: photo tile grid + DnD + lightbox
├── components/
│   ├── album-card.js       # Album card factory + edit/delete binding
│   ├── photo-tile.js       # Photo tile factory + delete binding
│   ├── lightbox.js         # Full-screen overlay: open/close/nav/keyboard
│   └── modal.js            # Create/edit album modal: name + date + validation
└── lib/
    ├── router.js           # Hash router: register routes, navigate, listen
    ├── api.js              # Fetch wrapper: /api/* calls + error normalisation
    └── drag-drop.js        # DnD controller + keyboard fallback
tests/
├── unit/                   # Vitest: router, api, drag-drop, data transforms
└── e2e/                    # Playwright: full flows for all 5 user stories
dist/                       # Vite build output (gitignored)
```

**Structure Decision**: Single-project layout. `server/` and `src/` coexist in one repo. Vite proxies API in development; Express serves `dist/` in production.

## Complexity Tracking

> No constitution violations. All gates pass with the chosen approach.

<!-- token-budget: compacted (level=medium) on 2026-05-23; original at plan.full.md -->

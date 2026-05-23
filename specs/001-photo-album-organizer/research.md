# Research: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Phase**: 0 — Technology Decisions

## Summary Decision Table

| Area | Decision | Key Reason |
|------|----------|------------|
| Backend | Node.js + Express | Local FS access; single lightweight dep |
| Database | better-sqlite3 (raw SQL) | Sync API, zero sub-deps, single-user fit |
| Images | Local path + Express serve | No upload per spec |
| Build | Vite 5.x | Native ESM, fast HMR, Vite-Vitest integration |
| UI | Vanilla HTML / CSS / JS | Zero framework overhead, minimal bundle |
| DnD | Native HTML5 DnD + keyboard fallback | Zero deps, WCAG compliant |
| Lightbox | Custom vanilla JS | ~50 lines, no dep justified |
| Routing | Hash-based, custom ~40-line router | No server config, two routes only |
| Testing | Vitest + Playwright | Vite-native unit + full E2E coverage |
| CSS | CSS Grid + Flexbox + custom properties | No framework needed |

## Runtime & Server

**Decision**: Node.js + Express.js backend.

Local filesystem access and SQLite require a server process; browser-only is not viable. Express is a single dependency covering routing, static file serving, and middleware.

**Alternatives considered**:
- *Fastify*: More sub-deps, no benefit for single-user app.
- *Raw `http` module*: Manual routing increases complexity (violates "simpler preferred" principle).
- *Electron*: 200MB+ runtime; incompatible with "minimal libraries" directive.

## Database

**Decision**: `better-sqlite3` with plain SQL schema (no ORM).

Synchronous API fits single-user local use with no async overhead or connection pool. Zero sub-dependencies; fastest Node.js SQLite bindings.

**Alternatives considered**:
- *`node-sqlite3`*: Async callback-based; no benefit here.
- *`sql.js` (WASM)*: Browser-side but requires File System Access API persistence — more complexity.
- *Prisma / Drizzle*: Full ORM overhead unjustified for a fixed small schema.

## Image Storage

**Decision**: Images stay on local filesystem; absolute `file_path` stored in SQLite; served via `GET /api/images/:id` (Express `res.sendFile`).

No copy, no upload, no cloud dependency — exactly per spec.

## Frontend Build

**Decision**: Vite 5.x + vanilla HTML/CSS/JS.

Fast HMR, minimal config, ESM-optimised build. CSS Grid + Flexbox handle all layout needs. Dev proxy (`/api` → Express:3000) avoids CORS.

## Drag and Drop

**Decision**: Native HTML5 DnD API + keyboard fallback.

Zero dependencies; works reliably on desktop (target platform). **Keyboard fallback required for WCAG 2.1 AA**: Enter/Space to select, Arrow keys to move, Enter to confirm, Escape to cancel.

**Alternatives considered**:
- *Sortable.js*: Adds a dependency; native + keyboard achieves the same compliance.
- *Pointer Events API*: More code for equivalent outcome.

## Lightbox

**Decision**: Custom vanilla JS — overlay div + CSS transitions + keyboard nav (~50 lines).

No library justified at this complexity. `Escape` closes; `←`/`→` navigate; focus trapped inside overlay (WCAG 2.1 AA).

## Client-Side Routing

**Decision**: Hash-based routing (`#/`, `#/album/:id`) with a custom ~40-line vanilla router.

No server-side fallback needed; works with two routes; zero dependencies.

## Testing

**Decision**: Vitest (unit) + Playwright (E2E).

Vitest integrates natively with Vite. Playwright drives full browser flows for all 5 user stories. Target: 80% line coverage (constitution requirement).

<!-- token-budget: compacted (level=medium) on 2026-05-23; original at research.full.md -->

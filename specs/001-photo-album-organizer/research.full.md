# Research: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Phase**: 0 — Technology Decisions

## Runtime & Server

**Decision**: Node.js + Express.js backend

**Rationale**: The app requires local filesystem access (to read photo files by path) and a SQLite database, neither of which is available in a pure browser environment. A lightweight Node.js server satisfies both constraints without adding significant complexity. Express is the single-dependency choice — it handles routing, static file serving, and middleware with minimal surface area.

**Alternatives considered**:
- *Fastify*: Marginally faster than Express but adds more sub-dependencies and a steeper learning curve; unnecessary for single-user local app.
- *Raw Node.js `http` module*: Zero dependencies but requires manual routing, increasing code complexity — violates the constitution's "simpler approach preferred" principle.
- *Electron*: Would simplify file access via native APIs but adds a 200MB+ runtime; incompatible with the "minimal libraries" directive and overkill for a local web app.

---

## Database

**Decision**: `better-sqlite3` with a manually managed schema

**Rationale**: Synchronous API is the right fit for a single-user local app — no async overhead, no connection pool needed, no concurrency issues. `better-sqlite3` has zero sub-dependencies and the fastest Node.js SQLite bindings available. Schema is plain SQL (no ORM) to keep complexity minimal.

**Alternatives considered**:
- *`node-sqlite3`*: Async but callback-based with a more complex API; no benefit for single-user use.
- *`sql.js` (WASM, in-browser)*: Runs in the browser without a server but requires manual persistence via File System Access API — more complexity, less reliability.
- *`Prisma` or `Drizzle`*: Full ORMs add dependencies and abstraction; unnecessary for a small fixed schema.

---

## Image Storage

**Decision**: Images remain on the local filesystem; the app stores the absolute file path in SQLite and serves the file via a dedicated Express endpoint.

**Rationale**: The spec explicitly states "images are not uploaded anywhere". The user selects files by path; the path is stored in the DB; Express reads and pipes the file on demand. No copy, no upload, no cloud dependency.

**Serving mechanism**: `GET /api/images/:id` → reads `file_path` from the `photos` table → `res.sendFile(file_path)`. The `Content-Type` is inferred from the file extension.

---

## Frontend Build

**Decision**: Vite 5.x as the build tool; vanilla HTML, CSS, and JavaScript as the UI layer

**Rationale**: Vite provides fast HMR in development and ESM-optimised production builds with minimal configuration. Vanilla JS keeps bundle size small (no framework overhead). CSS Grid and Flexbox handle all layout needs without a framework.

**Dev server proxy**: Vite's `server.proxy` configuration forwards `/api` requests to the Express server during development, so both processes run side-by-side without CORS issues.

---

## Drag and Drop

**Decision**: Native HTML5 Drag and Drop API with a keyboard-accessible fallback

**Rationale**: The native DnD API requires zero libraries and works reliably on desktop browsers (the app's target platform). It covers album reordering on the main page and photo reordering within albums.

**Accessibility note (WCAG 2.1 AA)**: Native HTML5 DnD is not keyboard accessible. A keyboard fallback MUST be implemented: select an item with Enter/Space, then move it with Arrow keys, confirm with Enter, cancel with Escape. This satisfies Gate 3 (UX Consistency).

**Alternatives considered**:
- *Sortable.js*: Polished library with keyboard and touch support; adds a dependency. Ruled out per "minimal libraries" directive — the native fallback achieves the same compliance.
- *Pointer Events API*: More flexible than DnD but requires more custom code for the same outcome.

---

## Lightbox

**Decision**: Custom vanilla JS lightbox — no library

**Rationale**: A lightbox is a single `<div>` overlay with CSS transitions and 30–50 lines of JS (open, close, prev/next, keyboard). There is no justification for a library dependency at this complexity level.

**Behaviour**: Click tile → overlay appears with full-size image, prev/next buttons, close button. Keyboard: `Escape` closes, `←`/`→` navigates. Focus is trapped inside the overlay while open (WCAG 2.1 AA requirement).

---

## Client-Side Routing

**Decision**: Hash-based routing (`#/` and `#/album/:id`) with a minimal vanilla JS router

**Rationale**: Hash routing works without any server-side fallback configuration, making it simpler to deploy. The entire router fits in ~40 lines of JS. No library needed.

**Route map**:
- `#/` — Main page (album grid)
- `#/album/:id` — Album detail (photo tile grid)

**Alternatives considered**:
- *History API routing*: Requires server-side catch-all for direct URL access; adds backend configuration complexity.
- *SPA router libraries (e.g., navigo)*: Unnecessary for two routes.

---

## Testing

**Decision**: Vitest (unit) + Playwright (E2E / integration)

**Rationale**: Vitest integrates natively with Vite's configuration — no separate bundler setup needed. Playwright drives real browser interactions and is the right tool for testing the full user flows (drag-and-drop, lightbox, album CRUD) required by constitution Gate 2.

**Coverage target**: 80% line coverage for new code (constitution requirement). Pure functions (API client, router, drag-drop utilities, data transformations) are covered by Vitest. Full user journeys are covered by Playwright.

---

## CSS Architecture

**Decision**: Single `style.css` with CSS custom properties (variables) for theming, CSS Grid for the tile layout, CSS Flexbox for page scaffolding

**Rationale**: No CSS framework needed — the layout requirements are well-defined (grid of tiles, album cards, one-column page layout). CSS variables provide theming consistency without a preprocessor. This avoids PostCSS or SASS dependencies.

---

## Summary Decision Table

| Area | Decision | Key Reason |
|------|----------|------------|
| Backend | Node.js + Express | Local FS access; minimal single dep |
| Database | better-sqlite3 (raw SQL) | Sync API, zero sub-deps, single-user fit |
| Images | Local path + Express serve | No upload per spec |
| Build | Vite 5.x | Native ESM, fast HMR, Vite-Vitest integration |
| UI | Vanilla HTML / CSS / JS | Zero framework overhead, minimal bundle |
| DnD | Native HTML5 DnD + keyboard fallback | Zero deps, WCAG compliant |
| Lightbox | Custom vanilla JS | ~50 lines, no dep justified |
| Routing | Hash-based, custom 40-line router | No server config, two routes only |
| Testing | Vitest + Playwright | Vite-native unit + full E2E coverage |
| CSS | CSS Grid + Flexbox + custom properties | No framework needed |

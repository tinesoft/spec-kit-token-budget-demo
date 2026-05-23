# Tasks: Photo Album Organizer

**Input**: `specs/001-photo-album-organizer/` | **Stack**: Vite + vanilla JS | Express + better-sqlite3 | Vitest + Playwright

- **[P]**: parallelizable (different files, no blocking deps) | **[US#]**: user story from spec.md

## Phase 1: Setup

- [ ] T001 Create all directories: `src/pages/`, `src/components/`, `src/lib/`, `server/routes/`, `tests/unit/`, `tests/e2e/`, `data/` (add `data/.gitkeep`); create top-level `index.html` stub and `vite.config.js` stub
- [ ] T002 Initialize `package.json` with all dependencies: `express`, `better-sqlite3`, `concurrently`; devDeps: `vite`, `vitest`, `@playwright/test`, `eslint`, `prettier`; add scripts: `dev` (concurrently vite + node server/index.js), `build`, `start`, `test`, `test:e2e`, `coverage`, `lint`, `format`
- [ ] T003 [P] Configure `vite.config.js`: dev proxy `/api` → `http://localhost:3000`, build output to `dist/`, base `/`
- [ ] T004 [P] Create `.eslintrc.js` (ES2022, browser + node envs, no-unused-vars, no-undef) and `.prettierrc` (singleQuote: true, semi: false, printWidth: 100)
- [ ] T005 [P] Create `.gitignore`: `node_modules/`, `dist/`, `data/albums.db`, `coverage/`, `.DS_Store`

**Checkpoint**: `npm install` succeeds; `npm run lint` runs without error

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: Complete before any user story phase begins.

- [ ] T006 Implement `server/db.js`: open/create `data/albums.db` via `better-sqlite3`; set `PRAGMA foreign_keys = ON`; run CREATE TABLE IF NOT EXISTS for `albums` and `photos` exactly as in `data-model.md`; create indexes `idx_photos_album_id` and `idx_albums_date`; export `db` singleton
- [ ] T007 [P] Implement `server/routes/albums.js`: `GET /api/albums` (all albums with year, photo_count, cover_photo_id ordered by year DESC + display_order ASC), `GET /api/albums/:id`, `POST /api/albums` (validate name + date), `PATCH /api/albums/:id` (update name and/or date, update updated_at), `DELETE /api/albums/:id` (cascade), `PATCH /api/albums/reorder` (batch update display_order in transaction); all error shapes per `contracts/api.md`
- [ ] T008 [P] Implement `server/routes/photos.js`: `GET /api/albums/:id/photos` (ordered by display_order ASC, omit file_path), `POST /api/albums/:id/photos` (validate paths exist + accepted extensions .jpg/.jpeg/.png/.gif/.webp, insert all valid, return added + rejected), `DELETE /api/photos/:id`, `PATCH /api/albums/:id/photos/reorder` (batch update display_order in transaction), `GET /api/images/:id` (read file_path from DB, `res.sendFile`, handle missing file with 500); all error shapes per `contracts/api.md`
- [ ] T009 Implement `server/index.js`: create Express app; mount `express.json()`; mount `/api/albums` router from albums.js; mount `/api/photos` and `/api/images` routes from photos.js; serve `dist/` as static in production (`NODE_ENV=production`); 404 handler returning `{ error: "Not found" }`; 500 handler; listen on port 3000
- [ ] T010 [P] Implement `src/lib/router.js`: `registerRoute(pattern, handler)` (pattern like `'#/'` or `'#/album/:id'`), `navigate(hash)` (sets `location.hash`), `listen()` (attaches `hashchange` + initial load); extracts named params from pattern into `params` object passed to handler; export `{ registerRoute, navigate, listen }`
- [ ] T011 [P] Implement `src/lib/api.js`: wrapper functions `get(url)`, `post(url, body)`, `patch(url, body)`, `del(url)` using `fetch`; all return `{ data, error }` — on non-2xx response, parse `{ error }` from JSON body; export all four functions
- [ ] T012 Create `index.html`: valid HTML5 document, `<div id="app"></div>`, `<script type="module" src="/src/main.js"></script>`
- [ ] T013 Implement `src/main.js`: import `registerRoute`, `listen` from `router.js`; import `renderHome` from `pages/home.js`; import `renderAlbum` from `pages/album.js`; register `#/` → `renderHome()`, `#/album/:id` → `renderAlbum(params.id)`; call `listen()`

**Checkpoint**: `GET http://localhost:3000/api/albums` returns `[]`; index.html loads at `http://localhost:5173`

## Phase 3: User Story 1 — Browse and View Albums (P1) 🎯 MVP

**Goal**: Main page shows albums grouped by year; clicking an album shows photo tiles; clicking a tile opens lightbox.

**Independent Test**: `npm run test:e2e -- us1-browse`

### Tests

- [ ] T014 [P] [US1] Write Vitest unit tests for `src/lib/router.js` in `tests/unit/router.test.js`: test route registration, exact match (`#/`), param extraction (`#/album/42` → `{ id: "42" }`), and `navigate()` changing hash
- [ ] T015 [P] [US1] Write Vitest unit tests for `src/lib/api.js` in `tests/unit/api.test.js`: mock `fetch`; test `get` success (returns `{ data }`), `post` success, non-2xx response (returns `{ error }`), network failure (returns `{ error }`)
- [ ] T016 [P] [US1] Write Playwright E2E test `tests/e2e/us1-browse.spec.js`: seed DB with 2 albums (different years) each with 2 photos; open `http://localhost:5173`; assert two year-group headings; assert album cards visible with names; click first album; assert photo tile grid; click first tile; assert lightbox overlay visible; press Escape; assert lightbox closed; press ArrowRight; assert next photo shown

### Implementation

- [ ] T017 [P] [US1] Create `src/style.css`: CSS custom properties (`--colour-bg`, `--colour-surface`, `--colour-accent`, `--space-sm/md/lg`, `--radius`); CSS reset; `.album-grid` (CSS Grid, `auto-fill`, `minmax(200px, 1fr)`, gap); `.photo-grid` (CSS Grid, `auto-fill`, `minmax(160px, 1fr)`, aspect-ratio 1/1); `.tile img` (100% width/height, object-fit: cover); `.lightbox` (fixed overlay, z-index 1000, flex centre); `.album-card` styles; responsive adjustments from 768px to 2560px
- [ ] T018 [P] [US1] Implement `src/components/album-card.js`: export `createAlbumCard(album)` returning a `<div class="album-card">` element; contains `<img>` with `src=/api/images/${album.cover_photo_id}` (or `/placeholder.svg` when `cover_photo_id` is null), `<span>` with album name, `data-album-id` attribute; click handler calls `navigate('#/album/' + album.id)`
- [ ] T019 [P] [US1] Implement `src/components/lightbox.js`: export `createLightbox()` returning `{ open(photos, index), close(), next(), prev() }`; renders fixed overlay `<div class="lightbox">` with `<img>`, prev/next `<button>`, close `<button>`; keyboard listeners: Escape → close, ArrowLeft → prev, ArrowRight → next; focus trap (cycle Tab between buttons); `aria-modal="true"`, `role="dialog"`
- [ ] T020 [P] [US1] Implement `src/components/photo-tile.js`: export `createPhotoTile(photo, onOpen)` returning `<div class="tile">` with `<img src="/api/images/${photo.id}" loading="lazy">`; click calls `onOpen(photo.display_order)` (index into ordered photos array); `aria-label="View ${photo.filename}"`
- [ ] T021 [US1] Implement `src/pages/home.js`: export `renderHome()`; call `api.get('/api/albums')`; group albums by `year` (descending); for each year group, render `<section>` with `<h2>${year}</h2>` and `.album-grid` containing `createAlbumCard()` per album; mount into `document.getElementById('app')`; show loading indicator while fetching; show empty state ("No albums yet") if result is empty
- [ ] T022 [US1] Implement `src/pages/album.js`: export `renderAlbum(id)`; fetch `GET /api/albums/${id}` and `GET /api/albums/${id}/photos` in parallel; render page with album name `<h1>`, back link to `#/`, and `.photo-grid`; init `createLightbox()`; render `createPhotoTile(photo, (idx) => lightbox.open(photos, idx))` for each photo; show loading while fetching; show empty state ("No photos yet") if album is empty

**Checkpoint**: US1 complete and independently testable

## Phase 4: User Story 2 — Reorder Albums by Drag and Drop (P2)

**Goal**: Albums drag-and-drop within year group; order persists after reload.

**Independent Test**: `npm run test:e2e -- us2-album-reorder`

### Tests

- [ ] T023 [P] [US2] Write Playwright E2E test `tests/e2e/us2-album-reorder.spec.js`: seed 3 albums in same year; open main page; drag second album to first position using `page.dragAndDrop`; assert new DOM order; reload page; assert order persisted via API

### Implementation

- [ ] T024 [P] [US2] Implement `src/lib/drag-drop.js`: export `initDragDrop(listEl, onReorder)` — attaches `dragstart`, `dragover`, `drop`, `dragend` listeners to `listEl`; moves dragged item in DOM during drag; calls `onReorder(orderedIds)` (array of `data-id` values in new order) on successful drop; **keyboard fallback**: pressing Enter/Space on a focused item "grabs" it (adds `.dragging` class, `aria-grabbed=true`); Arrow keys move it in the list; Enter confirms, Escape cancels; `aria-live` region announces position changes
- [ ] T025 [US2] Wire album DnD in `src/pages/home.js`: after rendering each year group's `.album-grid`, call `initDragDrop(gridEl, async (orderedIds) => { await api.patch('/api/albums/reorder', { order: orderedIds.map(Number) }) })`; on callback, reorder album card DOM nodes to match `orderedIds`; show error banner if API call fails

**Checkpoint**: US2 complete; keyboard arrow-key reorder saves album order

## Phase 5: User Story 3 — Create and Edit Albums (P3)

**Goal**: Create album with name + date; rename and change date of existing albums.

**Independent Test**: `npm run test:e2e -- us3-album-crud`

### Tests

- [ ] T026 [P] [US3] Write Playwright E2E test `tests/e2e/us3-album-crud.spec.js`: create album "Test Album" dated 2025-06-01 → assert card in "2025" group; rename to "Updated Album" → assert card name updated; change date to 2024-06-01 → assert card moved to "2024" group; try creating with empty name → assert validation error shown

### Implementation

- [ ] T027 [P] [US3] Implement `src/components/modal.js`: export `createModal({ title, initialValues, onSubmit, onCancel })`; renders `<dialog>` with `<h2>`, name `<input>` (required, aria-required), date `<input type="date">` (default today), submit/cancel `<button>`; inline validation: empty name blocks submit and shows error message; focus trapped inside dialog; `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to title; returns `{ open(), close() }`
- [ ] T028 [US3] Wire album creation in `src/pages/home.js`: add "New Album" `<button>` to page header; click opens `createModal` with empty values; on submit call `api.post('/api/albums', { name, date })`; on success insert `createAlbumCard(newAlbum)` into correct year group section (create `<section>` + heading if year not yet present); close modal; on error show inline error in modal
- [ ] T029 [US3] Wire album edit in `src/components/album-card.js`: add edit `<button aria-label="Edit album">` to card; click opens `createModal` pre-filled with album name and date; on submit call `api.patch('/api/albums/${id}', { name, date })`; on success update card name text; if year changed, move card DOM node to correct year group section (create or collapse sections as needed)

**Checkpoint**: US3 complete; modal focus trap and keyboard (Tab, Enter, Escape) work correctly

## Phase 6: User Story 4 — Add and Reorder Photos (P4)

**Goal**: Add local image file paths to album; tiles appear immediately; tiles reorderable via DnD.

**Independent Test**: `npm run test:e2e -- us4-photo-add`

### Tests

- [ ] T030 [P] [US4] Write Playwright E2E test `tests/e2e/us4-photo-add.spec.js`: open an existing empty album; enter 2 valid image paths in the path input; click "Add Photos"; assert 2 new tiles appear without page reload; enter an invalid path (non-image extension); click "Add Photos"; assert rejected error message shown; drag first tile to last position; reload; assert new photo order persisted

### Implementation

- [ ] T031 [US4] Add photo addition UI to `src/pages/album.js`: add `<textarea placeholder="Enter one absolute image path per line...">` and "Add Photos" `<button>` to album detail page; on click parse paths by line, call `api.post('/api/albums/${id}/photos', { paths })`; for each item in `added`, create and append `createPhotoTile()` to `.photo-grid` without reload; for each item in `rejected`, display rejection reason in an error list below the input; update `photos` array used by lightbox to include newly added photos
- [ ] T032 [US4] Wire photo tile DnD reorder in `src/pages/album.js`: after rendering photo tiles, call `initDragDrop(photoGridEl, async (orderedIds) => { await api.patch('/api/albums/${id}/photos/reorder', { order: orderedIds.map(Number) }) })`; on callback reorder tile DOM nodes to match `orderedIds` and rebuild the `photos` array so lightbox navigation order stays in sync

**Checkpoint**: US4 complete; keyboard fallback for photo tile reorder works

## Phase 7: User Story 5 — Delete a Photo or Album (P5)

**Goal**: Permanently delete a photo tile or entire album after user confirms.

**Independent Test**: `npm run test:e2e -- us5-delete`

### Tests

- [ ] T033 [P] [US5] Write Playwright E2E test `tests/e2e/us5-delete.spec.js`: open album with 2 photos; click delete on first photo tile; accept native confirm dialog; assert tile removed, second tile remains; click delete on first album card on main page; dismiss confirm dialog; assert card still present; accept confirm dialog on second attempt; assert card removed; verify empty year group section collapsed or shows empty state

### Implementation

- [ ] T034 [US5] Add album delete to `src/components/album-card.js`: add delete `<button aria-label="Delete album">` to card; click calls `window.confirm('Delete album "${name}" and all its photos?')`; if confirmed call `api.del('/api/albums/${id}')`; on 204 remove card DOM node from its year group; if year group is now empty, remove the `<section>` element; on error show alert with error message
- [ ] T035 [US5] Add photo delete to `src/components/photo-tile.js`: add delete `<button aria-label="Delete photo ${filename}">` to tile; click calls `window.confirm('Delete "${filename}"?')`; if confirmed call `api.del('/api/photos/${id}')`; on 204 remove tile DOM node from `.photo-grid`; remove photo from `photos` array used by lightbox; if lightbox is currently showing the deleted photo, close it

**Checkpoint**: All 5 user stories independently functional

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T036 [P] Add loading spinner to `src/pages/home.js` (shown while `GET /api/albums` is in flight, replaced by album grid on resolve) and `src/pages/album.js` (shown while photos load); use CSS animation defined in `src/style.css`
- [ ] T037 [P] Add empty state UI in `src/pages/home.js` (render "No albums yet" message with "New Album" button when album list is empty) and `src/pages/album.js` (render "No photos yet — add some below" when photos array is empty)
- [ ] T038 [P] Add error state banner in `src/pages/home.js` and `src/pages/album.js` — on API failure render `<div class="error-banner">` with human-readable message and retry button; remove banner on retry success
- [ ] T039 [P] WCAG 2.1 AA audit across all components: add `aria-label` to all icon-only buttons in `src/components/album-card.js`, `src/components/photo-tile.js`, `src/components/lightbox.js`, `src/components/modal.js`; add `aria-live="polite"` region to `src/lib/drag-drop.js` for keyboard move announcements; verify `role="dialog"` + `aria-modal="true"` on lightbox and modal; verify Tab order is logical in album card and photo tile
- [ ] T040 Write `tests/e2e/smoke.spec.js`: `npm run build` then start Express production server; navigate to `http://localhost:3000`; assert main page renders; assert page load time (performance timing) < 2000ms (SC-001)
- [ ] T041 [P] Run `npm run coverage`; verify ≥80% line coverage for `src/lib/router.js`, `src/lib/api.js`, `src/lib/drag-drop.js`; add missing unit tests in `tests/unit/drag-drop.test.js` if coverage gap found
- [ ] T042 [P] Run `npm run lint && npm run format -- --check`; fix any lint errors in `src/` and `server/`; ensure zero ESLint violations and consistent formatting

**Checkpoint**: All 42 tasks complete; all tests pass; coverage ≥80%; lint clean; production build serves correctly

## Dependencies & Execution Order

- **Phase 1**: No deps — start immediately
- **Phase 2**: Depends on Phase 1 — blocks all story phases
- **Phase 3–7**: All depend on Phase 2; run in priority order or in parallel
- **Phase 8**: Depends on all desired story phases

**Story deps**: US1–US5 all need Phase 2 only; US4 reuses drag-drop.js from US2 (implement US2 first or stub it).

**Within each story**: tests first (must FAIL) → components [P] → pages → checkpoint.

**Key parallel batches**:
- T003+T004+T005 (config files)
- T007+T008 after T006 (route files)
- T010+T011 (lib files)
- T014+T015+T016+T017+T018+T019+T020 (US1 tests + components)

## Implementation Strategy

| Milestone | Phases | Capability |
|-----------|--------|------------|
| MVP | 1–3 (T001–T022) | Browse albums, tile grid, lightbox |
| + Reorder | + Phase 4 | Album DnD reordering |
| + CRUD | + Phase 5 | Create and edit albums |
| + Photos | + Phase 6 | Add and reorder photos |
| Full | + Phases 7–8 | Delete, polish, WCAG, coverage |

**MVP validation**: after T022, run `npm run test:e2e -- us1-browse` and open browser to verify independently.

## Notes

- `window.confirm()` used for deletion — no extra modal dep needed
- `data/albums.db` is gitignored; each Playwright test seeds its own data in `beforeAll`
- Commit after each phase checkpoint

<!-- token-budget: compacted (level=medium) on 2026-05-23; original at tasks.full.md -->

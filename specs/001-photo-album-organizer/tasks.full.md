# Tasks: Photo Album Organizer

**Input**: Design documents from `specs/001-photo-album-organizer/`

**Prerequisites**: plan.md ✅ | spec.md ✅ | data-model.md ✅ | contracts/api.md ✅ | research.md ✅

**Stack**: Vite + vanilla JS/HTML/CSS | Node.js + Express | better-sqlite3 | Vitest + Playwright

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[US#]**: User story this task belongs to (US1–US5 from spec.md)

---

## Phase 1: Setup

**Purpose**: Project initialization and tooling

- [ ] T001 Create all directories: `src/pages/`, `src/components/`, `src/lib/`, `server/routes/`, `tests/unit/`, `tests/e2e/`, `data/` (add `data/.gitkeep`); create top-level `index.html` stub and `vite.config.js` stub
- [ ] T002 Initialize `package.json` with all dependencies: `express`, `better-sqlite3`, `concurrently`; devDeps: `vite`, `vitest`, `@playwright/test`, `eslint`, `prettier`; add scripts: `dev` (concurrently vite + node server/index.js), `build`, `start`, `test`, `test:e2e`, `coverage`, `lint`, `format`
- [ ] T003 [P] Configure `vite.config.js`: dev proxy `/api` → `http://localhost:3000`, build output to `dist/`, base `/`
- [ ] T004 [P] Create `.eslintrc.js` (ES2022, browser + node envs, no-unused-vars, no-undef) and `.prettierrc` (singleQuote: true, semi: false, printWidth: 100)
- [ ] T005 [P] Create `.gitignore`: `node_modules/`, `dist/`, `data/albums.db`, `coverage/`, `.DS_Store`

**Checkpoint**: `npm install` succeeds; `npm run lint` runs without error

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database, backend server, and frontend skeleton that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Implement `server/db.js`: open/create `data/albums.db` via `better-sqlite3`; set `PRAGMA foreign_keys = ON`; run CREATE TABLE IF NOT EXISTS for `albums` and `photos` exactly as in `data-model.md`; create indexes `idx_photos_album_id` and `idx_albums_date`; export `db` singleton
- [ ] T007 [P] Implement `server/routes/albums.js`: `GET /api/albums` (all albums with year, photo_count, cover_photo_id ordered by year DESC + display_order ASC), `GET /api/albums/:id`, `POST /api/albums` (validate name + date), `PATCH /api/albums/:id` (update name and/or date, update updated_at), `DELETE /api/albums/:id` (cascade), `PATCH /api/albums/reorder` (batch update display_order in transaction); all error shapes per `contracts/api.md`
- [ ] T008 [P] Implement `server/routes/photos.js`: `GET /api/albums/:id/photos` (ordered by display_order ASC, omit file_path), `POST /api/albums/:id/photos` (validate paths exist + accepted extensions .jpg/.jpeg/.png/.gif/.webp, insert all valid, return added + rejected), `DELETE /api/photos/:id`, `PATCH /api/albums/:id/photos/reorder` (batch update display_order in transaction), `GET /api/images/:id` (read file_path from DB, `res.sendFile`, handle missing file with 500); all error shapes per `contracts/api.md`
- [ ] T009 Implement `server/index.js`: create Express app; mount `express.json()`; mount `/api/albums` router from albums.js; mount `/api/photos` and `/api/images` routes from photos.js; serve `dist/` as static in production (`NODE_ENV=production`); 404 handler returning `{ error: "Not found" }`; 500 handler; listen on port 3000
- [ ] T010 [P] Implement `src/lib/router.js`: `registerRoute(pattern, handler)` (pattern like `'#/'` or `'#/album/:id'`), `navigate(hash)` (sets `location.hash`), `listen()` (attaches `hashchange` + initial load); extracts named params from pattern into `params` object passed to handler; export `{ registerRoute, navigate, listen }`
- [ ] T011 [P] Implement `src/lib/api.js`: wrapper functions `get(url)`, `post(url, body)`, `patch(url, body)`, `del(url)` using `fetch`; all return `{ data, error }` — on non-2xx response, parse `{ error }` from JSON body; export all four functions
- [ ] T012 Create `index.html`: valid HTML5 document, `<div id="app"></div>`, `<script type="module" src="/src/main.js"></script>`
- [ ] T013 Implement `src/main.js`: import `registerRoute`, `listen` from `router.js`; import `renderHome` from `pages/home.js`; import `renderAlbum` from `pages/album.js`; register `#/` → `renderHome()`, `#/album/:id` → `renderAlbum(params.id)`; call `listen()`

**Checkpoint**: `npm run dev` starts both servers; `GET http://localhost:3000/api/albums` returns `[]`; index.html loads at `http://localhost:5173`

---

## Phase 3: User Story 1 — Browse and View Albums (Priority: P1) 🎯 MVP

**Goal**: User can open the app, see all albums grouped by year on the main page, click into an album to see photos as tiles, and click a tile to open the lightbox.

**Independent Test**: `npm run test:e2e -- us1-browse` — loads app with seeded albums, verifies year-group headings, album cards with cover images, photo tile grid, lightbox open/close/navigate.

### Tests for User Story 1

- [ ] T014 [P] [US1] Write Vitest unit tests for `src/lib/router.js` in `tests/unit/router.test.js`: test route registration, exact match (`#/`), param extraction (`#/album/42` → `{ id: "42" }`), and `navigate()` changing hash
- [ ] T015 [P] [US1] Write Vitest unit tests for `src/lib/api.js` in `tests/unit/api.test.js`: mock `fetch`; test `get` success (returns `{ data }`), `post` success, non-2xx response (returns `{ error }`), network failure (returns `{ error }`)
- [ ] T016 [P] [US1] Write Playwright E2E test `tests/e2e/us1-browse.spec.js`: seed DB with 2 albums (different years) each with 2 photos; open `http://localhost:5173`; assert two year-group headings; assert album cards visible with names; click first album; assert photo tile grid; click first tile; assert lightbox overlay visible; press Escape; assert lightbox closed; press ArrowRight; assert next photo shown

### Implementation for User Story 1

- [ ] T017 [P] [US1] Create `src/style.css`: CSS custom properties (`--colour-bg`, `--colour-surface`, `--colour-accent`, `--space-sm/md/lg`, `--radius`); CSS reset; `.album-grid` (CSS Grid, `auto-fill`, `minmax(200px, 1fr)`, gap); `.photo-grid` (CSS Grid, `auto-fill`, `minmax(160px, 1fr)`, aspect-ratio 1/1); `.tile img` (100% width/height, object-fit: cover); `.lightbox` (fixed overlay, z-index 1000, flex centre); `.album-card` styles; responsive adjustments from 768px to 2560px
- [ ] T018 [P] [US1] Implement `src/components/album-card.js`: export `createAlbumCard(album)` returning a `<div class="album-card">` element; contains `<img>` with `src=/api/images/${album.cover_photo_id}` (or `/placeholder.svg` when `cover_photo_id` is null), `<span>` with album name, `data-album-id` attribute; click handler calls `navigate('#/album/' + album.id)`
- [ ] T019 [P] [US1] Implement `src/components/lightbox.js`: export `createLightbox()` returning `{ open(photos, index), close(), next(), prev() }`; renders fixed overlay `<div class="lightbox">` with `<img>`, prev/next `<button>`, close `<button>`; keyboard listeners: Escape → close, ArrowLeft → prev, ArrowRight → next; focus trap (cycle Tab between buttons); `aria-modal="true"`, `role="dialog"`
- [ ] T020 [P] [US1] Implement `src/components/photo-tile.js`: export `createPhotoTile(photo, onOpen)` returning `<div class="tile">` with `<img src="/api/images/${photo.id}" loading="lazy">`; click calls `onOpen(photo.display_order)` (index into ordered photos array); `aria-label="View ${photo.filename}"`
- [ ] T021 [US1] Implement `src/pages/home.js`: export `renderHome()`; call `api.get('/api/albums')`; group albums by `year` (descending); for each year group, render `<section>` with `<h2>${year}</h2>` and `.album-grid` containing `createAlbumCard()` per album; mount into `document.getElementById('app')`; show loading indicator while fetching; show empty state ("No albums yet") if result is empty
- [ ] T022 [US1] Implement `src/pages/album.js`: export `renderAlbum(id)`; fetch `GET /api/albums/${id}` and `GET /api/albums/${id}/photos` in parallel; render page with album name `<h1>`, back link to `#/`, and `.photo-grid`; init `createLightbox()`; render `createPhotoTile(photo, (idx) => lightbox.open(photos, idx))` for each photo; show loading while fetching; show empty state ("No photos yet") if album is empty

**Checkpoint**: `npm run test:e2e -- us1-browse` passes; lightbox keyboard navigation works; empty album shows placeholder cover

---

## Phase 4: User Story 2 — Reorder Albums by Drag and Drop (Priority: P2)

**Goal**: User drags album cards within a year group to a new position; new order persists after reload.

**Independent Test**: `npm run test:e2e -- us2-album-reorder` — drag album card to new position, reload page, verify order preserved.

### Tests for User Story 2

- [ ] T023 [P] [US2] Write Playwright E2E test `tests/e2e/us2-album-reorder.spec.js`: seed 3 albums in same year; open main page; drag second album to first position using `page.dragAndDrop`; assert new DOM order; reload page; assert order persisted via API

### Implementation for User Story 2

- [ ] T024 [P] [US2] Implement `src/lib/drag-drop.js`: export `initDragDrop(listEl, onReorder)` — attaches `dragstart`, `dragover`, `drop`, `dragend` listeners to `listEl`; moves dragged item in DOM during drag; calls `onReorder(orderedIds)` (array of `data-id` values in new order) on successful drop; **keyboard fallback**: pressing Enter/Space on a focused item "grabs" it (adds `.dragging` class, `aria-grabbed=true`); Arrow keys move it in the list; Enter confirms, Escape cancels; `aria-live` region announces position changes
- [ ] T025 [US2] Wire album DnD in `src/pages/home.js`: after rendering each year group's `.album-grid`, call `initDragDrop(gridEl, async (orderedIds) => { await api.patch('/api/albums/reorder', { order: orderedIds.map(Number) }) })`; on callback, reorder album card DOM nodes to match `orderedIds`; show error banner if API call fails

**Checkpoint**: `npm run test:e2e -- us2-album-reorder` passes; keyboard arrow-key reorder also moves and saves album order

---

## Phase 5: User Story 3 — Create and Edit Albums (Priority: P3)

**Goal**: User creates a new album (name + date), and can rename any album or change its date.

**Independent Test**: `npm run test:e2e -- us3-album-crud` — create album, verify in correct year group; rename, verify card updated; change date, verify album moves to new year group.

### Tests for User Story 3

- [ ] T026 [P] [US3] Write Playwright E2E test `tests/e2e/us3-album-crud.spec.js`: create album "Test Album" dated 2025-06-01 → assert card in "2025" group; rename to "Updated Album" → assert card name updated; change date to 2024-06-01 → assert card moved to "2024" group; try creating with empty name → assert validation error shown

### Implementation for User Story 3

- [ ] T027 [P] [US3] Implement `src/components/modal.js`: export `createModal({ title, initialValues, onSubmit, onCancel })`; renders `<dialog>` with `<h2>`, name `<input>` (required, aria-required), date `<input type="date">` (default today), submit/cancel `<button>`; inline validation: empty name blocks submit and shows error message; focus trapped inside dialog; `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to title; returns `{ open(), close() }`
- [ ] T028 [US3] Wire album creation in `src/pages/home.js`: add "New Album" `<button>` to page header; click opens `createModal` with empty values; on submit call `api.post('/api/albums', { name, date })`; on success insert `createAlbumCard(newAlbum)` into correct year group section (create `<section>` + heading if year not yet present); close modal; on error show inline error in modal
- [ ] T029 [US3] Wire album edit in `src/components/album-card.js`: add edit `<button aria-label="Edit album">` to card; click opens `createModal` pre-filled with album name and date; on submit call `api.patch('/api/albums/${id}', { name, date })`; on success update card name text; if year changed, move card DOM node to correct year group section (create or collapse sections as needed)

**Checkpoint**: `npm run test:e2e -- us3-album-crud` passes; modal focus trap and keyboard operation (Tab, Enter, Escape) work correctly

---

## Phase 6: User Story 4 — Add and Reorder Photos (Priority: P4)

**Goal**: User adds local image files to an album by entering paths; photos appear as tiles immediately; tiles can be reordered via drag and drop.

**Independent Test**: `npm run test:e2e -- us4-photo-add` — add two photo paths, verify tiles appear; drag first tile to end, reload, verify order persisted.

### Tests for User Story 4

- [ ] T030 [P] [US4] Write Playwright E2E test `tests/e2e/us4-photo-add.spec.js`: open an existing empty album; enter 2 valid image paths in the path input; click "Add Photos"; assert 2 new tiles appear without page reload; enter an invalid path (non-image extension); click "Add Photos"; assert rejected error message shown; drag first tile to last position; reload; assert new photo order persisted

### Implementation for User Story 4

- [ ] T031 [US4] Add photo addition UI to `src/pages/album.js`: add `<textarea placeholder="Enter one absolute image path per line...">` and "Add Photos" `<button>` to album detail page; on click parse paths by line, call `api.post('/api/albums/${id}/photos', { paths })`; for each item in `added`, create and append `createPhotoTile()` to `.photo-grid` without reload; for each item in `rejected`, display rejection reason in an error list below the input; update `photos` array used by lightbox to include newly added photos
- [ ] T032 [US4] Wire photo tile DnD reorder in `src/pages/album.js`: after rendering photo tiles, call `initDragDrop(photoGridEl, async (orderedIds) => { await api.patch('/api/albums/${id}/photos/reorder', { order: orderedIds.map(Number) }) })`; on callback reorder tile DOM nodes to match `orderedIds` and rebuild the `photos` array so lightbox navigation order stays in sync

**Checkpoint**: `npm run test:e2e -- us4-photo-add` passes; keyboard fallback for photo tile reorder also works

---

## Phase 7: User Story 5 — Delete a Photo or Album (Priority: P5)

**Goal**: User permanently deletes a photo from an album or an entire album, after confirming via dialog.

**Independent Test**: `npm run test:e2e -- us5-delete` — delete a photo tile (confirm), verify tile removed; cancel a deletion, verify tile remains; delete an album (confirm), verify card removed from main page.

### Tests for User Story 5

- [ ] T033 [P] [US5] Write Playwright E2E test `tests/e2e/us5-delete.spec.js`: open album with 2 photos; click delete on first photo tile; accept native confirm dialog; assert tile removed, second tile remains; click delete on first album card on main page; dismiss confirm dialog; assert card still present; accept confirm dialog on second attempt; assert card removed; verify empty year group section collapsed or shows empty state

### Implementation for User Story 5

- [ ] T034 [US5] Add album delete to `src/components/album-card.js`: add delete `<button aria-label="Delete album">` to card; click calls `window.confirm('Delete album "${name}" and all its photos?')`; if confirmed call `api.del('/api/albums/${id}')`; on 204 remove card DOM node from its year group; if year group is now empty, remove the `<section>` element; on error show alert with error message
- [ ] T035 [US5] Add photo delete to `src/components/photo-tile.js`: add delete `<button aria-label="Delete photo ${filename}">` to tile; click calls `window.confirm('Delete "${filename}"?')`; if confirmed call `api.del('/api/photos/${id}')`; on 204 remove tile DOM node from `.photo-grid`; remove photo from `photos` array used by lightbox; if lightbox is currently showing the deleted photo, close it

**Checkpoint**: `npm run test:e2e -- us5-delete` passes; all 5 user stories independently functional

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Loading/error/empty states, accessibility audit, build validation, coverage gate

- [ ] T036 [P] Add loading spinner to `src/pages/home.js` (shown while `GET /api/albums` is in flight, replaced by album grid on resolve) and `src/pages/album.js` (shown while photos load); use CSS animation defined in `src/style.css`
- [ ] T037 [P] Add empty state UI in `src/pages/home.js` (render "No albums yet" message with "New Album" button when album list is empty) and `src/pages/album.js` (render "No photos yet — add some below" when photos array is empty)
- [ ] T038 [P] Add error state banner in `src/pages/home.js` and `src/pages/album.js` — on API failure render `<div class="error-banner">` with human-readable message and retry button; remove banner on retry success
- [ ] T039 [P] WCAG 2.1 AA audit across all components: add `aria-label` to all icon-only buttons in `src/components/album-card.js`, `src/components/photo-tile.js`, `src/components/lightbox.js`, `src/components/modal.js`; add `aria-live="polite"` region to `src/lib/drag-drop.js` for keyboard move announcements; verify `role="dialog"` + `aria-modal="true"` on lightbox and modal; verify Tab order is logical in album card and photo tile
- [ ] T040 Write `tests/e2e/smoke.spec.js`: `npm run build` then start Express production server; navigate to `http://localhost:3000`; assert main page renders; assert page load time (performance timing) < 2000ms (SC-001)
- [ ] T041 [P] Run `npm run coverage`; verify ≥80% line coverage for `src/lib/router.js`, `src/lib/api.js`, `src/lib/drag-drop.js`; add missing unit tests in `tests/unit/drag-drop.test.js` if coverage gap found
- [ ] T042 [P] Run `npm run lint && npm run format -- --check`; fix any lint errors in `src/` and `server/`; ensure zero ESLint violations and consistent formatting

**Checkpoint**: All 42 tasks complete; all tests pass; coverage ≥80%; lint clean; production build serves correctly

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — blocks all user story phases
- **Phase 3–7 (User Stories)**: All depend on Phase 2; can proceed in priority order or in parallel across team members
- **Phase 8 (Polish)**: Depends on all desired user story phases

### User Story Dependencies

- **US1 (P1)**: Can start after Phase 2 — no dependency on other stories
- **US2 (P2)**: Can start after Phase 2 — reuses `album-card.js` from US1 but does not depend on US1 being complete
- **US3 (P3)**: Can start after Phase 2 — adds to `home.js` and `album-card.js`, independently testable
- **US4 (P4)**: Can start after Phase 2 — adds to `album.js`, reuses `drag-drop.js` from US2 (implement US2 first or stub it)
- **US5 (P5)**: Can start after Phase 2 — adds delete buttons to `album-card.js` and `photo-tile.js`

### Within Each User Story

1. Write tests first (verify they FAIL before implementation)
2. Implement components/library modules (marked [P] — run in parallel)
3. Implement pages (depend on components)
4. Verify checkpoint independently before moving to next story

### Parallel Opportunities

- T003, T004, T005 can run in parallel (different config files)
- T007, T008 can run in parallel after T006 (different route files)
- T010, T011 can run in parallel (different library files)
- T014, T015, T016 can run in parallel (different test files)
- T017, T018, T019, T020 can run in parallel (different component files)
- T023, T024 can run in parallel (test + library)
- T026, T027 can run in parallel (test + component)
- T030, T031 can start in parallel after Phase 2
- T036, T037, T038, T039, T041, T042 can all run in parallel

---

## Parallel Example: User Story 1

```
# Run all in parallel:
T014: tests/unit/router.test.js
T015: tests/unit/api.test.js
T016: tests/e2e/us1-browse.spec.js  (write test first, verify it fails)
T017: src/style.css
T018: src/components/album-card.js
T019: src/components/lightbox.js
T020: src/components/photo-tile.js

# Then sequentially (depend on above):
T021: src/pages/home.js
T022: src/pages/album.js
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup)
2. Complete Phase 2 (Foundational) — blocks everything
3. Complete Phase 3 (US1: Browse albums + lightbox)
4. **STOP and VALIDATE**: run `npm run test:e2e -- us1-browse`, open browser, verify
5. Demo-able: a fully working read-only photo browser

### Incremental Delivery

| Milestone | Stories | Capability Added |
|-----------|---------|-----------------|
| MVP | US1 | Browse albums, tile grid, lightbox |
| + US2 | US1+2 | Drag-and-drop album reordering |
| + US3 | US1–3 | Create and edit albums |
| + US4 | US1–4 | Add and reorder photos |
| Full | US1–5 | Delete photos and albums |

---

## Notes

- [P] = different files, no blocking dependencies within the batch
- [US#] maps each task to its user story for traceability
- Tests MUST be written before implementation and must FAIL initially
- Use `window.confirm()` for deletion dialogs (no modal dep needed — simplest approach per "minimal libraries")
- `data/albums.db` is gitignored; seed data for tests is created programmatically in each Playwright test's `beforeAll`
- Commit after each phase checkpoint

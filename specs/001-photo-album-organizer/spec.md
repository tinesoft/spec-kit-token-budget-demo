# Feature Specification: Photo Album Organizer

**Feature Branch**: `001-photo-album-organizer`
**Created**: 2026-05-23 | **Status**: Draft

**Input**: "Build an application that can help me organize my photos in separate photo albums. Albums are grouped by date and can be re-organized by dragging and dropping on the main page. Albums are never in other nested albums. Within each album, photos are previewed in a tile-like interface."

## Clarifications

### Session 2026-05-23

- Q: Can users reorder photos within an album? → A: Yes, photos can be reordered within an album via drag and drop.
- Q: What happens when a user clicks a photo tile? → A: Clicking a photo opens a full-screen lightbox/overlay with prev/next navigation.
- Q: Does the app require a login to access? → A: No login — app is open to anyone who can reach it.
- Q: Can users rename an album or change its date after creation? → A: Yes, users can rename an album and change its date after creation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse and View Albums (Priority: P1)

User opens the app and sees all albums grouped by date, each showing a cover thumbnail and name. Clicking an album shows photos in a tile grid. Clicking a photo tile opens a full-screen lightbox with prev/next navigation.

**Why this priority**: Core read experience; fundamental value of the organizer.

**Independent Test**: Load app with albums, verify date grouping, click album for tile grid, click tile for lightbox.

**Acceptance Scenarios**:

1. **Given** the app has existing albums, **When** the user opens the main page, **Then** all albums are visible, grouped by date period, each showing a cover image and album name.
2. **Given** the main page, **When** the user clicks an album, **Then** the album opens and displays all photos as tiles in a grid layout.
3. **Given** an album with many photos, **When** the user views the album, **Then** photos are displayed as evenly sized tiles that fill available space.
4. **Given** the album tile view, **When** the user clicks a photo tile, **Then** a full-screen lightbox overlay opens showing the photo, with prev/next navigation and a close control.
5. **Given** the lightbox is open, **When** the user navigates to the next or previous photo, **Then** the adjacent photo in the album's current order is displayed.

### User Story 2 - Reorder Albums by Drag and Drop (Priority: P2)

User drags an album card to a new position within its date group on the main page. The new order persists across reloads.

**Why this priority**: Primary differentiator from a read-only gallery; enables personalized curation.

**Independent Test**: Drag album to new position, reload page, confirm order is saved.

**Acceptance Scenarios**:

1. **Given** the main page with multiple albums, **When** the user drags an album to a new position, **Then** the album moves there and other albums reflow.
2. **Given** a repositioned album, **When** the user reloads the page, **Then** the custom order is preserved.
3. **Given** an album being dragged, **When** dragging is in progress, **Then** a visible drag indicator shows the drop target position.
4. **Given** albums in different date groups, **When** the user drops an album into a different group's area, **Then** the album remains in its original date group.

### User Story 3 - Create and Edit Albums (Priority: P3)

User creates a new album with a name and date (default today). User can also rename an existing album or change its date.

**Why this priority**: Core to the "organize" goal; without creation the app is view-only.

**Independent Test**: Create album, verify it appears in correct date group; rename it, verify update.

**Acceptance Scenarios**:

1. **Given** the main page, **When** the user initiates album creation and provides a name, **Then** a new empty album appears in the correct date group.
2. **Given** a new album form, **When** no name is provided, **Then** the system prevents creation and shows a validation message.
3. **Given** a new album form, **When** a date is not chosen, **Then** today's date is used by default.
4. **Given** an existing album, **When** the user renames it, **Then** the new name appears on the card and within the album view.
5. **Given** an existing album, **When** the user changes its date, **Then** the album moves to the correct date group on the main page.

### User Story 4 - Add and Reorder Photos (Priority: P4)

User opens an album and adds image files by selecting local paths. Photos appear as tiles immediately. User can also reorder photo tiles via drag and drop.

**Why this priority**: Essential for a functional organizer; requires P1–P3 infrastructure.

**Independent Test**: Upload photos, verify tiles appear; drag a tile to new position, reload, confirm order.

**Acceptance Scenarios**:

1. **Given** an open album, **When** the user selects image files to add, **Then** the photos appear as new tiles in the grid.
2. **Given** an upload in progress, **When** complete, **Then** new photos are visible without a page reload.
3. **Given** a non-image file selected, **When** the user attempts to add it, **Then** the system rejects the file and shows a descriptive error message.
4. **Given** an album with multiple photos, **When** the user drags a photo tile to a new position, **Then** the photo moves there and the new order persists across reloads.

### User Story 5 - Delete a Photo or Album (Priority: P5)

User permanently removes a photo from an album, or deletes an entire album (including all its photos), after confirming.

**Why this priority**: Cleanup capability; not needed for core value delivery.

**Independent Test**: Delete a photo, confirm tile removed; delete an album, confirm it's gone from main page.

**Acceptance Scenarios**:

1. **Given** an open album, **When** the user deletes a photo, **Then** that tile is removed from the grid.
2. **Given** the main page, **When** the user deletes an album, **Then** the album card disappears.
3. **Given** an album with photos, **When** the user deletes the album, **Then** all photos within it are also permanently removed.
4. **Given** a delete action, **When** triggered, **Then** the user is asked to confirm before deletion proceeds.

### Edge Cases

- Album with no photos: still displayed with a placeholder cover image.
- Drag released outside a valid drop zone: album returns to its original position.
- Two albums with the same date: both appear in the same group, ordered by custom arrangement.
- Photo upload failure (e.g., network interruption): error shown, no broken tile added.
- Very long album name: truncated with ellipsis in card view; full name accessible on hover or inside the album.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST display all albums on a single main page, organized into groups by date period (year/month).
- **FR-002**: Each album card on the main page MUST show a cover thumbnail and the album's name.
- **FR-003**: Albums MUST NOT be nested inside other albums — the album hierarchy is always flat (one level only).
- **FR-004**: Users MUST be able to reorder albums via drag and drop on the main page.
- **FR-005**: The custom album order MUST be persisted across page reloads and sessions.
- **FR-006**: Drag-and-drop reordering MUST be constrained within a date group (albums cannot be moved to a different date group via drag).
- **FR-007**: Users MUST be able to open an album and view its photos in a tile grid layout.
- **FR-008**: Photo tiles within an album MUST be uniform in size and arranged in a responsive grid.
- **FR-009**: Users MUST be able to create a new album with a name and an associated date.
- **FR-010**: Users MUST be able to upload one or more photos (image files) to an album.
- **FR-011**: The system MUST reject non-image file uploads and display a user-friendly error.
- **FR-012**: Users MUST be able to delete individual photos from an album.
- **FR-013**: Users MUST be able to delete an entire album (including all its photos).
- **FR-014**: Destructive actions (photo/album deletion) MUST require user confirmation before proceeding.
- **FR-015**: Albums with no photos MUST still be displayed with a placeholder cover image.
- **FR-016**: Users MUST be able to reorder photos within an album via drag and drop, and the custom photo order MUST be persisted.
- **FR-017**: Clicking a photo tile MUST open a full-screen lightbox overlay displaying the photo at full size, with navigation controls to move to the previous or next photo in the album.
- **FR-018**: The lightbox MUST be dismissible (e.g., via a close button, pressing Escape, or clicking outside the photo).
- **FR-019**: Users MUST be able to rename an album after creation.
- **FR-020**: Users MUST be able to change the date associated with an album after creation; doing so MUST move the album to the correct date group on the main page.

### Key Entities

- **Album**: Named collection of photos with a date, cover image (first photo by display order, or placeholder), and a display_order position within its date group.
- **Photo**: Image file reference belonging to exactly one album. Has file_path (absolute), filename, upload timestamp, and display_order within its album.
- **Date Group**: Derived display concept — computed from album dates at query time (year granularity). Never stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can view all albums on the main page in under 2 seconds after app load.
- **SC-002**: Drag-and-drop reordering completes with visual confirmation within 300 milliseconds of drop, without a page reload.
- **SC-003**: Users can create a new album and have it appear on the main page in under 5 seconds end to end.
- **SC-004**: A single photo upload completes and the tile appears in under 10 seconds on standard broadband.
- **SC-005**: 95% of first-time users can create an album, add photos, and reorder albums without external help.
- **SC-006**: Albums and photo tiles render correctly on screen widths from 768px to 2560px.

## Assumptions

- Single-user app, no authentication — openly accessible to anyone who can reach the URL. Auth is explicitly out of scope for v1.
- Accepted image formats: JPEG, PNG, GIF, WebP. RAW/HEIC out of scope for v1.
- Albums are grouped by album date (not photo EXIF metadata).
- Date grouping is year-level (e.g., all 2024 albums in a "2024" group); month-level is a future enhancement.
- Web browser only; native mobile app out of scope for v1.
- Photo storage is local filesystem only; no external cloud integration for v1.
- Drag-and-drop order is stored server-side and persists across devices.

<!-- token-budget: compacted (level=medium) on 2026-05-23; original at spec.full.md -->

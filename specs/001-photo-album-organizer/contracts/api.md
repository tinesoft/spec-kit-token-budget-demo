# API Contract: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Phase**: 1 — Design
**Base URL**: `/api` | **Content-Type**: `application/json` (except image endpoint)

## Conventions

- Timestamps: ISO 8601 strings. Dates: `YYYY-MM-DD`.
- `display_order`: non-negative integer; gaps allowed.
- Errors: `{ "error": "<message>" }` — `400` validation, `404` not found, `500` server fault.

---

## Albums

### `GET /api/albums`

List all albums ordered by year DESC, `display_order` ASC.

**Response `200`**:
```json
[
  {
    "id": 3,
    "name": "Summer Camping",
    "date": "2025-07-14",
    "year": "2025",
    "display_order": 0,
    "photo_count": 24,
    "cover_photo_id": 17,
    "created_at": "2025-07-15T10:00:00.000Z",
    "updated_at": "2025-07-15T10:00:00.000Z"
  }
]
```
`cover_photo_id` is `null` when album has no photos.

### `GET /api/albums/:id`

**Response `200`**: Single album object (same shape). `404` if not found.

### `POST /api/albums`

**Body**: `{ "name": "Winter Trip", "date": "2026-01-10" }` — both required.

**Response `201`**: Created album (`photo_count: 0`, `cover_photo_id: null`). `400` if validation fails.

### `PATCH /api/albums/:id`

Update `name` and/or `date`. At least one required. Changing `date` moves album to correct date group.

**Body**: `{ "name": "Winter Trip 2026", "date": "2026-01-12" }` (both optional)

**Response `200`**: Updated album. `400` if no fields provided. `404` if not found.

### `DELETE /api/albums/:id`

Cascade-deletes album and all photos. Physical files are **not** deleted.

**Response `204`** (empty). `404` if not found.

### `PATCH /api/albums/reorder`

Batch-update `display_order` for all albums in a date group.

**Body**: `{ "order": [3, 7, 1, 5] }` — all album IDs for the affected year group, in desired sequence.

**Response `200`**: `{ "updated": 4 }`. `400` if array is empty or invalid.

---

## Photos

### `GET /api/albums/:id/photos`

List photos in album ordered by `display_order` ASC. (`file_path` omitted from response.)

**Response `200`**:
```json
[
  { "id": 17, "album_id": 3, "filename": "IMG_4521.jpg", "display_order": 0, "added_at": "..." }
]
```
`404` if album not found.

### `POST /api/albums/:id/photos`

Register local image files with the album. Files are not moved or copied.

**Body**: `{ "paths": ["/Users/alice/Pictures/IMG_4521.jpg"] }` — required, non-empty array of absolute paths. Each path validated to exist and have an accepted extension (`.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`).

**Response `201`**:
```json
{
  "added": [{ "id": 17, "album_id": 3, "filename": "IMG_4521.jpg", "display_order": 0, "added_at": "..." }],
  "rejected": []
}
```
Invalid paths appear in `rejected`: `{ "path": "...", "reason": "Unsupported file type" }`. `400` if all paths rejected.

### `DELETE /api/photos/:id`

Remove photo record. Physical file is **not** deleted.

**Response `204`** (empty). `404` if not found.

### `PATCH /api/albums/:id/photos/reorder`

Batch-update `display_order` for all photos in album.

**Body**: `{ "order": [18, 17, 20, 19] }` — must contain all photo IDs for the album.

**Response `200`**: `{ "updated": 4 }`. `400` if order is incomplete.

---

## Images

### `GET /api/images/:id`

Stream the image file for photo `:id`. `Content-Type` set by file extension.

**Response `200`**: Binary image data. `404` if photo not in DB. `500` if file not accessible on disk.

---

## Error Reference

| Status | When |
|--------|------|
| 400 | Validation failure (missing field, invalid format, wrong type) |
| 404 | Album or photo does not exist |
| 500 | Unhandled server error or filesystem access failure |

<!-- token-budget: compacted (level=medium) on 2026-05-23; original at api.full.md -->

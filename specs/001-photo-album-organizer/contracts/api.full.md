# API Contract: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Phase**: 1 — Design
**Base URL**: `/api` (proxied from Vite dev server; served directly by Express in production)
**Content-Type**: `application/json` for all request/response bodies unless noted

---

## Common Conventions

- All timestamps are ISO 8601 strings (e.g., `"2026-05-23T14:30:00.000Z"`).
- All dates are ISO 8601 date strings `YYYY-MM-DD` (e.g., `"2026-05-23"`).
- `display_order` values are non-negative integers. Gaps are permitted.
- Errors always return `{ "error": "<human-readable message>" }`.
- `400 Bad Request` — invalid input (validation failure).
- `404 Not Found` — resource does not exist.
- `500 Internal Server Error` — unexpected server fault.

---

## Albums

### List All Albums

```
GET /api/albums
```

Returns all albums ordered by year (descending) then `display_order` (ascending). Each album includes its year bucket for client-side grouping and the ID of its cover photo (if any).

**Response `200 OK`**:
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

`cover_photo_id` is `null` when the album has no photos.

---

### Get Single Album

```
GET /api/albums/:id
```

**Response `200 OK`**: Same shape as a single element from the list response.

**Response `404 Not Found`**:
```json
{ "error": "Album not found" }
```

---

### Create Album

```
POST /api/albums
```

**Request body**:
```json
{
  "name": "Winter Trip",
  "date": "2026-01-10"
}
```

- `name`: required, non-empty string.
- `date`: required, valid ISO 8601 date string.

**Response `201 Created`**: Created album object (same shape as list item, `photo_count: 0`, `cover_photo_id: null`).

**Response `400 Bad Request`**:
```json
{ "error": "name is required and must not be empty" }
```

---

### Update Album

```
PATCH /api/albums/:id
```

Updates `name` and/or `date`. Both fields are optional; at least one must be provided.

**Request body** (all fields optional):
```json
{
  "name": "Winter Trip 2026",
  "date": "2026-01-12"
}
```

- Changing `date` causes the album to move to a different date group on the main page (handled client-side by re-rendering).

**Response `200 OK`**: Updated album object.

**Response `400 Bad Request`**:
```json
{ "error": "At least one of name or date must be provided" }
```

**Response `404 Not Found`**:
```json
{ "error": "Album not found" }
```

---

### Delete Album

```
DELETE /api/albums/:id
```

Deletes the album and all its photos (cascade). The physical image files on disk are **not** deleted.

**Response `204 No Content`**: Empty body.

**Response `404 Not Found`**:
```json
{ "error": "Album not found" }
```

---

### Reorder Albums

```
PATCH /api/albums/reorder
```

Updates `display_order` for a set of albums within the same date group. All provided IDs must belong to the same year group.

**Request body**:
```json
{
  "order": [3, 7, 1, 5]
}
```

`order`: array of album IDs in the desired sequence (first = lowest `display_order`). Must contain all album IDs for the affected year group.

**Response `200 OK`**:
```json
{ "updated": 4 }
```

**Response `400 Bad Request`**:
```json
{ "error": "order must be a non-empty array of album IDs" }
```

---

## Photos

### List Photos in Album

```
GET /api/albums/:id/photos
```

Returns all photos in the album ordered by `display_order` ascending.

**Response `200 OK`**:
```json
[
  {
    "id": 17,
    "album_id": 3,
    "filename": "IMG_4521.jpg",
    "display_order": 0,
    "added_at": "2025-07-15T10:05:00.000Z"
  }
]
```

`file_path` is intentionally omitted from the response for security (not needed by the client; images are accessed via `/api/images/:id`).

**Response `404 Not Found`**:
```json
{ "error": "Album not found" }
```

---

### Add Photo to Album

```
POST /api/albums/:id/photos
```

Registers one or more local image files with the album. The files must already exist on the local filesystem; they are not moved or copied.

**Request body**:
```json
{
  "paths": [
    "/Users/alice/Pictures/IMG_4521.jpg",
    "/Users/alice/Pictures/IMG_4522.jpg"
  ]
}
```

- `paths`: required, non-empty array of absolute filesystem paths.
- Each path is validated to exist and to have an accepted image extension (`.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`).

**Response `201 Created`**:
```json
{
  "added": [
    { "id": 17, "album_id": 3, "filename": "IMG_4521.jpg", "display_order": 0, "added_at": "..." },
    { "id": 18, "album_id": 3, "filename": "IMG_4522.jpg", "display_order": 1, "added_at": "..." }
  ],
  "rejected": []
}
```

If some paths are invalid, they appear in `rejected`:
```json
{
  "added": [...],
  "rejected": [
    { "path": "/Users/alice/Documents/report.pdf", "reason": "Unsupported file type" }
  ]
}
```

If **all** paths are rejected, the response is `400 Bad Request` with the full `rejected` list.

---

### Delete Photo

```
DELETE /api/photos/:id
```

Removes the photo record from the database. The physical file on disk is **not** deleted.

**Response `204 No Content`**: Empty body.

**Response `404 Not Found`**:
```json
{ "error": "Photo not found" }
```

---

### Reorder Photos in Album

```
PATCH /api/albums/:id/photos/reorder
```

Updates `display_order` for all photos in the album.

**Request body**:
```json
{
  "order": [18, 17, 20, 19]
}
```

`order`: array of photo IDs in the desired sequence. Must contain all photo IDs for the album.

**Response `200 OK`**:
```json
{ "updated": 4 }
```

**Response `400 Bad Request`**:
```json
{ "error": "order must contain all photo IDs for this album" }
```

---

## Images

### Serve Image File

```
GET /api/images/:id
```

Reads the `file_path` for photo `:id` from the database and streams the file to the client. The `Content-Type` header is set based on the file extension.

This is the only endpoint that returns non-JSON content.

**Response `200 OK`**: Binary image data with appropriate `Content-Type` (e.g., `image/jpeg`).

**Response `404 Not Found`**:
```json
{ "error": "Photo not found" }
```

**Response `500 Internal Server Error`** (file exists in DB but not on disk):
```json
{ "error": "Image file not accessible" }
```

---

## Error Reference

| HTTP Status | When |
|-------------|------|
| 400 | Validation failure (missing required field, invalid format, wrong type) |
| 404 | Resource (album or photo) does not exist |
| 500 | Unhandled server error or filesystem access failure |

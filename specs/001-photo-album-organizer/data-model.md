# Data Model: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Phase**: 1 — Design

## Overview

Two persisted entities: **Album** and **Photo**. A **Date Group** is a derived display concept, computed at query time from album dates — it is never stored.

Images are not stored in the database. Only the absolute filesystem path is recorded; the file remains in its original location on the user's device.

---

## Entity: Album

Represents a named collection of photos associated with a calendar date.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Surrogate key |
| `name` | TEXT | NOT NULL | Display name; shown on album card and within album view |
| `date` | TEXT | NOT NULL | ISO 8601 date string `YYYY-MM-DD`; determines which date group the album belongs to |
| `display_order` | INTEGER | NOT NULL DEFAULT 0 | User-defined sort position within the album's date group (year bucket) |
| `created_at` | TEXT | NOT NULL DEFAULT `datetime('now')` | Creation timestamp (ISO 8601) |
| `updated_at` | TEXT | NOT NULL DEFAULT `datetime('now')` | Last-modified timestamp; updated on every PATCH |

**Business rules**:
- `name` must be non-empty (validated at API layer).
- `date` must be a valid ISO 8601 date. Year is extracted at query time for grouping.
- `display_order` values are non-negative integers. Gaps are allowed; order is determined by ascending sort. On reorder, all sibling albums in the date group have their `display_order` updated in a single transaction.
- Deleting an album cascades to all its photos (enforced by foreign key constraint on `photos`).
- The cover image is derived at query time as the photo with the lowest `display_order` in the album. No stored foreign key to avoid circular dependency.

---

## Entity: Photo

Represents a reference to an image file, belonging to exactly one album.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Surrogate key |
| `album_id` | INTEGER | NOT NULL, REFERENCES albums(id) ON DELETE CASCADE | Parent album |
| `file_path` | TEXT | NOT NULL | Absolute filesystem path to the original image file |
| `filename` | TEXT | NOT NULL | Display filename (basename of `file_path`) |
| `display_order` | INTEGER | NOT NULL DEFAULT 0 | User-defined sort position within the album; determines tile order and lightbox navigation order |
| `added_at` | TEXT | NOT NULL DEFAULT `datetime('now')` | Timestamp when the photo was added to the album |

**Business rules**:
- `file_path` must be an absolute path to an existing readable image file (validated at write time).
- Accepted image extensions: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp` (validated at API layer; others rejected with a descriptive error).
- A photo belongs to exactly one album. Moving a photo between albums is out of scope for v1.
- `display_order` behaves identically to album `display_order` — reorder updates all siblings in the album in a single transaction.
- Deleting the last photo in an album leaves the album intact with a placeholder cover.

---

## Derived Concept: Date Group

A Date Group is **not stored**. It is computed at query time by extracting the 4-digit year from each album's `date` column using `strftime('%Y', date)`.

**Example query** (list all albums grouped by year, ordered by display_order within each group):

```sql
SELECT
  strftime('%Y', date) AS year,
  id, name, date, display_order
FROM albums
ORDER BY year DESC, display_order ASC;
```

The API returns albums with a `year` field; the frontend groups them for display.

---

## SQLite Schema (DDL)

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS albums (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL CHECK(length(trim(name)) > 0),
  date          TEXT    NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id      INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  file_path     TEXT    NOT NULL,
  filename      TEXT    NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  added_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_photos_album_id ON photos(album_id);
CREATE INDEX IF NOT EXISTS idx_albums_date     ON albums(date);
```

**Notes**:
- `PRAGMA foreign_keys = ON` must be set on every new connection — SQLite disables FK enforcement by default.
- The `CHECK` constraint on `albums.name` enforces non-empty names at the database layer (redundant with API validation but provides defense-in-depth).

---

## Entity Relationship Diagram

```
┌─────────────────────────┐        ┌───────────────────────────────┐
│         albums          │        │            photos              │
├─────────────────────────┤        ├───────────────────────────────┤
│ id           INTEGER PK │◄───┐   │ id           INTEGER PK       │
│ name         TEXT       │    └───│ album_id     INTEGER FK (→id) │
│ date         TEXT       │        │ file_path    TEXT             │
│ display_order INTEGER   │        │ filename     TEXT             │
│ created_at   TEXT       │        │ display_order INTEGER         │
│ updated_at   TEXT       │        │ added_at     TEXT             │
└─────────────────────────┘        └───────────────────────────────┘

Cardinality: Album 1 ──── N Photos (CASCADE DELETE)

Derived at query time:
  Date Group  = strftime('%Y', albums.date)
  Cover Photo = MIN(display_order) photo WHERE album_id = album.id
```

---

## State Transitions

### Album Lifecycle

```
[Create] → exists (empty)
         → [Add Photos] → exists (with photos)
         → [Rename / Change Date] → exists (updated)
         → [Reorder] → exists (repositioned in date group)
         → [Delete] → (gone; all photos cascade-deleted)
```

### Photo Lifecycle

```
[Add to Album] → exists (in album)
              → [Reorder within Album] → exists (new position)
              → [Open in Lightbox] → (ephemeral UI state; no DB change)
              → [Delete] → (gone)
```

---

## Data Volume Assumptions

- Single-user app; no concurrent writes.
- Assumed upper bound: ~500 albums, ~50,000 photos. SQLite handles this with ease at the query patterns used.
- No pagination required for v1; all albums are loaded on the main page. If album count grows large, the `display_order` + index on `date` ensures fast reads.

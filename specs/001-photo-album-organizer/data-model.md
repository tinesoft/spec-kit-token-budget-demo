# Data Model: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Phase**: 1 — Design

## Overview

Two persisted entities: **Album** and **Photo**. **Date Group** is a derived display concept computed at query time — never stored. Images are not stored in the database; only the absolute filesystem path is recorded.

## Entity: Album

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Surrogate key |
| `name` | TEXT | NOT NULL | Display name on card and album view |
| `date` | TEXT | NOT NULL | ISO 8601 `YYYY-MM-DD`; determines date group |
| `display_order` | INTEGER | NOT NULL DEFAULT 0 | Sort position within date group (ascending) |
| `created_at` | TEXT | NOT NULL DEFAULT `datetime('now')` | Creation timestamp |
| `updated_at` | TEXT | NOT NULL DEFAULT `datetime('now')` | Updated on every PATCH |

**Business rules**:
- `name` must be non-empty (validated at API and DB layer via CHECK constraint).
- Year is extracted at query time via `strftime('%Y', date)` for date grouping.
- On reorder, all sibling albums in the date group have `display_order` updated in a single transaction.
- Deleting an album cascades to all its photos.
- Cover image = photo with lowest `display_order` in the album (derived at query time; no stored FK to avoid circular dependency).

## Entity: Photo

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Surrogate key |
| `album_id` | INTEGER | NOT NULL, REFERENCES albums(id) ON DELETE CASCADE | Parent album |
| `file_path` | TEXT | NOT NULL | Absolute filesystem path to original image |
| `filename` | TEXT | NOT NULL | Display name (basename of `file_path`) |
| `display_order` | INTEGER | NOT NULL DEFAULT 0 | Sort position within album; determines tile and lightbox nav order |
| `added_at` | TEXT | NOT NULL DEFAULT `datetime('now')` | Timestamp when added to album |

**Business rules**:
- `file_path` must be absolute and point to an existing readable image file (validated at write time).
- Accepted extensions: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`; others rejected with a descriptive error.
- A photo belongs to exactly one album; moving between albums is out of scope for v1.
- On reorder, all siblings in the album are updated in a single transaction.
- Deleting the last photo leaves the album intact with a placeholder cover.

## Derived: Date Group

Computed by `strftime('%Y', date)` on the `albums` table. Not stored. Example query:

```sql
SELECT strftime('%Y', date) AS year, id, name, date, display_order
FROM albums
ORDER BY year DESC, display_order ASC;
```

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

`PRAGMA foreign_keys = ON` must be set on every new connection (SQLite disables FK enforcement by default).

## Entity Relationship

```
┌─────────────────────────┐        ┌───────────────────────────────┐
│         albums          │        │            photos              │
├─────────────────────────┤        ├───────────────────────────────┤
│ id           INTEGER PK │◄───┐   │ id           INTEGER PK       │
│ name         TEXT       │    └───│ album_id     INTEGER FK       │
│ date         TEXT       │        │ file_path    TEXT             │
│ display_order INTEGER   │        │ filename     TEXT             │
│ created_at   TEXT       │        │ display_order INTEGER         │
│ updated_at   TEXT       │        │ added_at     TEXT             │
└─────────────────────────┘        └───────────────────────────────┘

Cardinality: Album 1 ──── N Photos (CASCADE DELETE)
Cover Photo  = MIN(display_order) photo WHERE album_id = album.id
```

## State Transitions

**Album**: Create → (empty) → Add Photos → Rename/Change Date → Reorder → Delete (cascades photos)

**Photo**: Add to Album → Reorder → Open in Lightbox (UI-only) → Delete

## Scale Assumptions

Single-user; assumed upper bound ~500 albums, ~50,000 photos. No pagination for v1. `display_order` + index on `date` ensures fast reads at this scale.

<!-- token-budget: compacted (level=medium) on 2026-05-23; original at data-model.full.md -->

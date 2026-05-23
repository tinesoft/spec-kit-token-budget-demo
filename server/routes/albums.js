import { Router } from 'express'
import db from '../db.js'

const router = Router()

// GET /api/albums - list all albums with year, photo_count, cover_photo_id
router.get('/', (_req, res) => {
  try {
    const albums = db
      .prepare(
        `SELECT
          a.id,
          a.name,
          a.date,
          strftime('%Y', a.date) AS year,
          a.display_order,
          COUNT(p.id) AS photo_count,
          (SELECT p2.id FROM photos p2 WHERE p2.album_id = a.id ORDER BY p2.display_order ASC LIMIT 1) AS cover_photo_id,
          a.created_at,
          a.updated_at
        FROM albums a
        LEFT JOIN photos p ON p.album_id = a.id
        GROUP BY a.id
        ORDER BY strftime('%Y', a.date) DESC, a.display_order ASC`,
      )
      .all()
    res.json(albums)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/albums/:id - single album
router.get('/:id', (req, res) => {
  try {
    const album = db
      .prepare(
        `SELECT
          a.id,
          a.name,
          a.date,
          strftime('%Y', a.date) AS year,
          a.display_order,
          COUNT(p.id) AS photo_count,
          (SELECT p2.id FROM photos p2 WHERE p2.album_id = a.id ORDER BY p2.display_order ASC LIMIT 1) AS cover_photo_id,
          a.created_at,
          a.updated_at
        FROM albums a
        LEFT JOIN photos p ON p.album_id = a.id
        WHERE a.id = ?
        GROUP BY a.id`,
      )
      .get(req.params.id)

    if (!album) {
      return res.status(404).json({ error: 'Album not found' })
    }
    res.json(album)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/albums - create album
router.post('/', (req, res) => {
  const { name, date } = req.body || {}

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Name is required and must not be empty' })
  }
  if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Date is required and must be in YYYY-MM-DD format' })
  }

  try {
    const maxOrder = db
      .prepare('SELECT COALESCE(MAX(display_order), -1) + 1 AS next FROM albums')
      .get()
    const result = db
      .prepare('INSERT INTO albums (name, date, display_order) VALUES (?, ?, ?)')
      .run(name.trim(), date, maxOrder.next)

    const album = db
      .prepare(
        `SELECT
          a.id, a.name, a.date,
          strftime('%Y', a.date) AS year,
          a.display_order,
          0 AS photo_count,
          NULL AS cover_photo_id,
          a.created_at, a.updated_at
        FROM albums a WHERE a.id = ?`,
      )
      .get(result.lastInsertRowid)

    res.status(201).json(album)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/albums/reorder - must be before /:id to avoid conflict
router.patch('/reorder', (req, res) => {
  const { order } = req.body || {}

  if (!Array.isArray(order) || order.length === 0) {
    return res.status(400).json({ error: 'order must be a non-empty array of album IDs' })
  }
  if (!order.every((id) => Number.isInteger(id) && id > 0)) {
    return res.status(400).json({ error: 'All IDs in order must be positive integers' })
  }

  try {
    const update = db.prepare('UPDATE albums SET display_order = ? WHERE id = ?')
    const reorder = db.transaction((ids) => {
      for (let i = 0; i < ids.length; i++) {
        update.run(i, ids[i])
      }
      return ids.length
    })
    const updated = reorder(order)
    res.json({ updated })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/albums/:id - update album
router.patch('/:id', (req, res) => {
  const { name, date } = req.body || {}

  if (name === undefined && date === undefined) {
    return res.status(400).json({ error: 'At least one field (name or date) is required' })
  }
  if (name !== undefined && (typeof name !== 'string' || name.trim().length === 0)) {
    return res.status(400).json({ error: 'Name must not be empty' })
  }
  if (date !== undefined && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
    return res.status(400).json({ error: 'Date must be in YYYY-MM-DD format' })
  }

  try {
    const existing = db.prepare('SELECT id FROM albums WHERE id = ?').get(req.params.id)
    if (!existing) {
      return res.status(404).json({ error: 'Album not found' })
    }

    const fields = []
    const values = []
    if (name !== undefined) {
      fields.push('name = ?')
      values.push(name.trim())
    }
    if (date !== undefined) {
      fields.push('date = ?')
      values.push(date)
    }
    fields.push("updated_at = datetime('now')")
    values.push(req.params.id)

    db.prepare(`UPDATE albums SET ${fields.join(', ')} WHERE id = ?`).run(...values)

    const album = db
      .prepare(
        `SELECT
          a.id, a.name, a.date,
          strftime('%Y', a.date) AS year,
          a.display_order,
          COUNT(p.id) AS photo_count,
          (SELECT p2.id FROM photos p2 WHERE p2.album_id = a.id ORDER BY p2.display_order ASC LIMIT 1) AS cover_photo_id,
          a.created_at, a.updated_at
        FROM albums a
        LEFT JOIN photos p ON p.album_id = a.id
        WHERE a.id = ?
        GROUP BY a.id`,
      )
      .get(req.params.id)

    res.json(album)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/albums/:id
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM albums WHERE id = ?').get(req.params.id)
    if (!existing) {
      return res.status(404).json({ error: 'Album not found' })
    }
    db.prepare('DELETE FROM albums WHERE id = ?').run(req.params.id)
    res.status(204).end()
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router

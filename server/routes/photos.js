import { Router } from 'express'
import { existsSync } from 'fs'
import { extname, basename } from 'path'
import db from '../db.js'

const router = Router()
const ACCEPTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp'])

// GET /api/albums/:id/photos
router.get('/albums/:id/photos', (req, res) => {
  try {
    const album = db.prepare('SELECT id FROM albums WHERE id = ?').get(req.params.id)
    if (!album) {
      return res.status(404).json({ error: 'Album not found' })
    }
    const photos = db
      .prepare(
        `SELECT id, album_id, filename, display_order, added_at
         FROM photos
         WHERE album_id = ?
         ORDER BY display_order ASC`,
      )
      .all(req.params.id)
    res.json(photos)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/albums/:id/photos
router.post('/albums/:id/photos', (req, res) => {
  const { paths } = req.body || {}

  if (!Array.isArray(paths) || paths.length === 0) {
    return res.status(400).json({ error: 'paths must be a non-empty array of absolute file paths' })
  }

  try {
    const album = db.prepare('SELECT id FROM albums WHERE id = ?').get(req.params.id)
    if (!album) {
      return res.status(404).json({ error: 'Album not found' })
    }

    const maxOrder = db
      .prepare('SELECT COALESCE(MAX(display_order), -1) + 1 AS next FROM photos WHERE album_id = ?')
      .get(req.params.id)
    let nextOrder = maxOrder.next

    const added = []
    const rejected = []

    const insert = db.prepare(
      'INSERT INTO photos (album_id, file_path, filename, display_order) VALUES (?, ?, ?, ?)',
    )

    const addPhotos = db.transaction(() => {
      for (const p of paths) {
        if (typeof p !== 'string' || !p.trim()) {
          rejected.push({ path: p, reason: 'Invalid path' })
          continue
        }
        const ext = extname(p).toLowerCase()
        if (!ACCEPTED_EXTENSIONS.has(ext)) {
          rejected.push({ path: p, reason: 'Unsupported file type' })
          continue
        }
        if (!existsSync(p)) {
          rejected.push({ path: p, reason: 'File not found' })
          continue
        }
        const filename = basename(p)
        const result = insert.run(req.params.id, p, filename, nextOrder)
        const photo = db
          .prepare(
            'SELECT id, album_id, filename, display_order, added_at FROM photos WHERE id = ?',
          )
          .get(result.lastInsertRowid)
        added.push(photo)
        nextOrder++
      }
    })

    addPhotos()

    if (added.length === 0) {
      return res.status(400).json({ error: 'All paths were rejected', added, rejected })
    }

    res.status(201).json({ added, rejected })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/photos/:id
router.delete('/photos/:id', (req, res) => {
  try {
    const photo = db.prepare('SELECT id FROM photos WHERE id = ?').get(req.params.id)
    if (!photo) {
      return res.status(404).json({ error: 'Photo not found' })
    }
    db.prepare('DELETE FROM photos WHERE id = ?').run(req.params.id)
    res.status(204).end()
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/albums/:id/photos/reorder
router.patch('/albums/:id/photos/reorder', (req, res) => {
  const { order } = req.body || {}

  if (!Array.isArray(order) || order.length === 0) {
    return res.status(400).json({ error: 'order must be a non-empty array of photo IDs' })
  }
  if (!order.every((id) => Number.isInteger(id) && id > 0)) {
    return res.status(400).json({ error: 'All IDs in order must be positive integers' })
  }

  try {
    const album = db.prepare('SELECT id FROM albums WHERE id = ?').get(req.params.id)
    if (!album) {
      return res.status(404).json({ error: 'Album not found' })
    }

    const update = db.prepare('UPDATE photos SET display_order = ? WHERE id = ? AND album_id = ?')
    const reorder = db.transaction((ids) => {
      for (let i = 0; i < ids.length; i++) {
        update.run(i, ids[i], req.params.id)
      }
      return ids.length
    })
    const updated = reorder(order)
    res.json({ updated })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/images/:id
router.get('/images/:id', (req, res) => {
  try {
    const photo = db.prepare('SELECT file_path FROM photos WHERE id = ?').get(req.params.id)
    if (!photo) {
      return res.status(404).json({ error: 'Photo not found' })
    }
    res.sendFile(photo.file_path, (err) => {
      if (err) {
        res.status(500).json({ error: 'Could not read image file' })
      }
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router

/**
 * Database seeding utilities for E2E tests
 * Uses direct DB access (not API) for reliable test setup
 */
import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { mkdirSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const dbPath = join(__dirname, '..', '..', 'data', 'albums.db')

let _db = null

function getDb() {
  if (!_db) {
    mkdirSync(join(__dirname, '..', '..', 'data'), { recursive: true })
    _db = new Database(dbPath)
    _db.pragma('foreign_keys = ON')
  }
  return _db
}

/**
 * Clear all data from DB
 */
export function clearDb() {
  const db = getDb()
  db.prepare('DELETE FROM photos').run()
  db.prepare('DELETE FROM albums').run()
}

/**
 * Create a test album
 */
export function seedAlbum({ name, date, display_order = 0 }) {
  const db = getDb()
  const result = db
    .prepare('INSERT INTO albums (name, date, display_order) VALUES (?, ?, ?)')
    .run(name, date, display_order)
  return db.prepare('SELECT * FROM albums WHERE id = ?').get(result.lastInsertRowid)
}

/**
 * Create test image files and add to album
 */
export function seedPhotos(albumId, count = 2) {
  const db = getDb()
  const dir = join(tmpdir(), 'photo-album-e2e-images')
  mkdirSync(dir, { recursive: true })

  const photos = []
  for (let i = 0; i < count; i++) {
    const filename = `test-photo-${albumId}-${i + 1}.jpg`
    const filePath = join(dir, filename)

    // Write minimal JPEG
    writeFileSync(
      filePath,
      Buffer.from(
        'ffd8ffe000104a46494600010100000100010000' +
        'ffdb004300080606070605080707070909080a0c' +
        '140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20' +
        '242e2720222c231c1c2837292c30313434341f27' +
        '393d38323c2e333432ffc00b080001000101011100' +
        'ffc4001f0000010501010101010100000000000000' +
        '000102030405060708090a0bffda00080101000000' +
        '01fffd9',
        'hex'
      )
    )

    const result = db
      .prepare(
        'INSERT INTO photos (album_id, file_path, filename, display_order) VALUES (?, ?, ?, ?)'
      )
      .run(albumId, filePath, filename, i)

    photos.push(
      db.prepare('SELECT * FROM photos WHERE id = ?').get(result.lastInsertRowid)
    )
  }
  return photos
}

/**
 * Create a temp image file
 */
export function createTempImage(name = 'test.jpg') {
  const dir = join(tmpdir(), 'photo-album-e2e-images')
  mkdirSync(dir, { recursive: true })
  const filePath = join(dir, name)
  writeFileSync(
    filePath,
    Buffer.from('ffd8ffe000104a46494600010100000100010000ffdb004300ffda000001fffd9', 'hex')
  )
  return filePath
}

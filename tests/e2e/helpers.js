/**
 * Test helpers for E2E tests
 * These helpers use the API to seed test data
 */

const BASE_URL = 'http://localhost:3000'

/**
 * Create a test album via API
 */
export async function createAlbum(request, { name, date }) {
  const response = await request.post(`${BASE_URL}/api/albums`, {
    data: { name, date },
  })
  return response.json()
}

/**
 * Delete all albums (for cleanup)
 */
export async function clearAlbums(request) {
  const response = await request.get(`${BASE_URL}/api/albums`)
  const albums = await response.json()
  for (const album of albums) {
    await request.delete(`${BASE_URL}/api/albums/${album.id}`)
  }
}

/**
 * Add photos to album via API (using test image paths)
 * Creates temp image files if needed
 */
export async function addPhotosToAlbum(request, albumId, paths) {
  const response = await request.post(`${BASE_URL}/api/albums/${albumId}/photos`, {
    data: { paths },
  })
  return response.json()
}

/**
 * Get test image paths (creates actual files for testing)
 */
export function getTestImagePaths(count = 2) {
  const { tmpdir } = require('os')
  const { writeFileSync, mkdirSync } = require('fs')
  const { join } = require('path')

  const dir = join(tmpdir(), 'photo-album-test-images')
  mkdirSync(dir, { recursive: true })

  const paths = []
  for (let i = 0; i < count; i++) {
    const p = join(dir, `test-photo-${Date.now()}-${i}.jpg`)
    // Write a minimal valid JPEG (just 1x1 white pixel)
    writeFileSync(
      p,
      Buffer.from(
        'ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc00b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffda00080101000000000000000000000000000001fffd9',
        'hex'
      )
    )
    paths.push(p)
  }
  return paths
}

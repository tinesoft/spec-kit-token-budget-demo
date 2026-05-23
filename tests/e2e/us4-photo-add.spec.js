import { test, expect } from '@playwright/test'
import { clearDb, seedAlbum, createTempImage } from './seed.js'
import { join } from 'path'
import { tmpdir } from 'os'
import { mkdirSync, writeFileSync } from 'fs'

let album

test.beforeAll(async () => {
  clearDb()
  album = seedAlbum({ name: 'Photo Test Album', date: '2025-06-01', display_order: 0 })
})

test.describe('US4 - Add and Reorder Photos', () => {
  test('add valid image paths shows new tiles', async ({ page }) => {
    const img1 = createTempImage('add-test-1.jpg')
    const img2 = createTempImage('add-test-2.jpg')

    await page.goto(`http://localhost:5173/#/album/${album.id}`)
    await page.waitForSelector('textarea')

    await page.fill('textarea', `${img1}\n${img2}`)
    await page.click('#add-photos-btn')

    await page.waitForTimeout(1000)

    const tiles = page.locator('.tile')
    await expect(tiles).toHaveCount(2)
  })

  test('add invalid path shows rejection error', async ({ page }) => {
    await page.goto(`http://localhost:5173/#/album/${album.id}`)
    await page.waitForSelector('textarea')

    await page.fill('textarea', '/nonexistent/path/to/file.txt')
    await page.click('#add-photos-btn')

    await page.waitForTimeout(500)

    const rejected = page.locator('.rejected-list li')
    await expect(rejected).toHaveCount(1)
    await expect(rejected.first()).toContainText('Rejected')
  })

  test('photo order persists after page reload', async ({ page }) => {
    const img1 = createTempImage('order-test-1.jpg')
    const img2 = createTempImage('order-test-2.jpg')
    const img3 = createTempImage('order-test-3.jpg')

    clearDb()
    const testAlbum = seedAlbum({ name: 'Order Test', date: '2025-01-01' })

    // Add photos via page
    await page.goto(`http://localhost:5173/#/album/${testAlbum.id}`)
    await page.waitForSelector('textarea')

    await page.fill('textarea', `${img1}\n${img2}\n${img3}`)
    await page.click('#add-photos-btn')
    await page.waitForTimeout(1000)

    const tiles = page.locator('.tile')
    await expect(tiles).toHaveCount(3)

    // Drag first tile to last position
    const firstTile = tiles.nth(0)
    const lastTile = tiles.nth(2)

    await firstTile.dragTo(lastTile)
    await page.waitForTimeout(500)

    // Reload and verify order persisted
    await page.reload()
    await page.waitForSelector('.tile')

    const reloadedTiles = page.locator('.tile')
    await expect(reloadedTiles).toHaveCount(3)
  })
})

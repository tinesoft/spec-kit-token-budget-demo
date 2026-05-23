import { test, expect } from '@playwright/test'
import { clearDb, seedAlbum, seedPhotos } from './seed.js'

let album1, album2

test.beforeAll(async () => {
  clearDb()
  album1 = seedAlbum({ name: 'Delete Test Album 1', date: '2025-01-15', display_order: 0 })
  album2 = seedAlbum({ name: 'Delete Test Album 2', date: '2025-02-20', display_order: 1 })
  seedPhotos(album1.id, 2)
})

test.describe('US5 - Delete Photo or Album', () => {
  test('delete photo tile removes it while other remains', async ({ page }) => {
    await page.goto(`http://localhost:5173/#/album/${album1.id}`)
    await page.waitForSelector('.tile')

    const tiles = page.locator('.tile')
    await expect(tiles).toHaveCount(2)

    // Hover over first tile to show actions
    const firstTile = tiles.first()
    await firstTile.hover()

    // Set up dialog handler to accept
    page.on('dialog', (dialog) => dialog.accept())

    await firstTile.locator('[aria-label^="Delete photo"]').click()

    await page.waitForTimeout(500)

    // One tile should remain
    await expect(tiles).toHaveCount(1)
  })

  test('dismiss confirm dialog keeps album card', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    const cards = page.locator('.album-card')
    const initialCount = await cards.count()

    const firstCard = cards.first()
    await firstCard.hover()

    // Dismiss dialog
    page.once('dialog', (dialog) => dialog.dismiss())

    await firstCard.locator('[aria-label="Delete album"]').click()

    await page.waitForTimeout(500)

    // Card should still be present
    await expect(cards).toHaveCount(initialCount)
  })

  test('accept confirm dialog removes album card', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    const cards = page.locator('.album-card')
    const initialCount = await cards.count()
    expect(initialCount).toBeGreaterThan(0)

    // Target album2
    const album2Card = page.locator(`[data-album-id="${album2.id}"]`)
    await album2Card.hover()

    // Accept the confirm dialog
    page.once('dialog', (dialog) => dialog.accept())

    await album2Card.locator('[aria-label="Delete album"]').click()

    await page.waitForTimeout(500)

    await expect(album2Card).not.toBeAttached()
  })

  test('deleting last album in year group removes section', async ({ page }) => {
    // Create a standalone album in 2023
    clearDb()
    const loneAlbum = seedAlbum({ name: 'Lone Album', date: '2023-06-01', display_order: 0 })

    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.year-section')

    const section2023 = page.locator('[data-year="2023"]')
    await expect(section2023).toBeVisible()

    const card = page.locator(`[data-album-id="${loneAlbum.id}"]`)
    await card.hover()

    page.once('dialog', (dialog) => dialog.accept())
    await card.locator('[aria-label="Delete album"]').click()

    await page.waitForTimeout(500)

    // Year section should be removed
    await expect(section2023).not.toBeAttached()
  })
})

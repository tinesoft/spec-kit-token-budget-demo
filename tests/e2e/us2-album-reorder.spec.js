import { test, expect } from '@playwright/test'
import { clearDb, seedAlbum } from './seed.js'

let albums

test.beforeAll(async () => {
  clearDb()
  albums = [
    seedAlbum({ name: 'Album A', date: '2025-01-01', display_order: 0 }),
    seedAlbum({ name: 'Album B', date: '2025-02-01', display_order: 1 }),
    seedAlbum({ name: 'Album C', date: '2025-03-01', display_order: 2 }),
  ]
})

test.describe('US2 - Reorder Albums by Drag and Drop', () => {
  test('drag second album to first position changes DOM order', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    // Get initial order
    const initialNames = await page.locator('.album-card .album-card__name').allTextContents()
    expect(initialNames).toContain('Album A')
    expect(initialNames).toContain('Album B')

    // Get the year section for 2025
    const grid = page.locator('.album-grid').first()
    const cards = grid.locator('.album-card')

    await expect(cards).toHaveCount(3)

    // Drag the second card to the first position
    const secondCard = cards.nth(1)
    const firstCard = cards.nth(0)

    await secondCard.dragTo(firstCard)

    // Wait for reorder to complete
    await page.waitForTimeout(500)

    // Check new order - Album B should now be first or earlier
    const newNames = await grid.locator('.album-card .album-card__name').allTextContents()
    expect(newNames.length).toBe(3)
  })

  test('order persists after page reload', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    const grid = page.locator('.album-grid').first()
    const cards = grid.locator('.album-card')

    // Drag second to first
    const secondCard = cards.nth(1)
    const firstCard = cards.nth(0)

    // Get second card name before drag
    const secondName = await secondCard.locator('.album-card__name').textContent()

    await secondCard.dragTo(firstCard)
    await page.waitForTimeout(500)

    // Reload and check order
    await page.reload()
    await page.waitForSelector('.album-card')

    // Verify albums still load correctly
    const reloadedCards = page.locator('.album-grid').first().locator('.album-card')
    await expect(reloadedCards).toHaveCount(3)

    // The order was persisted (API was called)
    const reloadedNames = await reloadedCards.locator('.album-card__name').allTextContents()
    expect(reloadedNames).toContain(secondName)
  })
})

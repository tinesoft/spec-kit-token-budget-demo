import { test, expect, beforeAll } from '@playwright/test'
import { clearDb, seedAlbum, seedPhotos } from './seed.js'

let album1, album2

test.beforeAll(async () => {
  clearDb()
  // Two albums in different years
  album1 = seedAlbum({ name: 'Summer 2025', date: '2025-07-14', display_order: 0 })
  album2 = seedAlbum({ name: 'Winter 2024', date: '2024-12-20', display_order: 0 })
  seedPhotos(album1.id, 2)
  seedPhotos(album2.id, 2)
})

test.describe('US1 - Browse and View Albums', () => {
  test('shows two year-group headings', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.year-section')

    const headings = page.locator('.year-section h2')
    await expect(headings).toHaveCount(2)
    await expect(headings.nth(0)).toHaveText('2025')
    await expect(headings.nth(1)).toHaveText('2024')
  })

  test('shows album cards with names', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    const cards = page.locator('.album-card')
    await expect(cards).toHaveCount(2)

    await expect(page.locator('[data-album-id]').filter({ hasText: 'Summer 2025' })).toBeVisible()
    await expect(page.locator('[data-album-id]').filter({ hasText: 'Winter 2024' })).toBeVisible()
  })

  test('clicking album card navigates to album detail', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    await page.locator('.album-card').first().click()
    await page.waitForURL(`**/#/album/${album1.id}`)
    await expect(page.locator('h1')).toHaveText('Summer 2025')
  })

  test('album detail shows photo tile grid', async ({ page }) => {
    await page.goto(`http://localhost:5173/#/album/${album1.id}`)
    await page.waitForSelector('.photo-grid')

    const tiles = page.locator('.tile')
    await expect(tiles).toHaveCount(2)
  })

  test('clicking photo tile opens lightbox', async ({ page }) => {
    await page.goto(`http://localhost:5173/#/album/${album1.id}`)
    await page.waitForSelector('.tile')

    await page.locator('.tile').first().click()
    await expect(page.locator('.lightbox')).toBeVisible()
  })

  test('pressing Escape closes lightbox', async ({ page }) => {
    await page.goto(`http://localhost:5173/#/album/${album1.id}`)
    await page.waitForSelector('.tile')

    await page.locator('.tile').first().click()
    await expect(page.locator('.lightbox')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.locator('.lightbox')).not.toBeVisible()
  })

  test('pressing ArrowRight shows next photo', async ({ page }) => {
    await page.goto(`http://localhost:5173/#/album/${album1.id}`)
    await page.waitForSelector('.tile')

    await page.locator('.tile').first().click()
    await expect(page.locator('.lightbox')).toBeVisible()

    const firstSrc = await page.locator('.lightbox__img').getAttribute('src')

    await page.keyboard.press('ArrowRight')

    const secondSrc = await page.locator('.lightbox__img').getAttribute('src')
    expect(firstSrc).not.toBe(secondSrc)
  })
})

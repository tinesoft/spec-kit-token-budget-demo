import { test, expect } from '@playwright/test'
import { clearDb } from './seed.js'

test.beforeAll(async () => {
  clearDb()
})

test.describe('US3 - Create and Edit Albums', () => {
  test('create album shows card in correct year group', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('#new-album-btn')

    await page.click('#new-album-btn')
    await page.waitForSelector('dialog[open]')

    await page.fill('#modal-name', 'Test Album')
    await page.fill('#modal-date', '2025-06-01')
    await page.click('button[type="submit"]')

    await page.waitForSelector('.album-card')

    // Find the 2025 section
    const section2025 = page.locator('[data-year="2025"]')
    await expect(section2025).toBeVisible()
    await expect(section2025.locator('.album-card__name').filter({ hasText: 'Test Album' })).toBeVisible()
  })

  test('rename album updates card name', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    // Hover to show actions
    const card = page.locator('.album-card').filter({ hasText: 'Test Album' })
    await card.hover()

    // Click edit button
    await card.locator('[aria-label="Edit album"]').click()
    await page.waitForSelector('dialog[open]')

    // Update name
    await page.fill('#modal-name', 'Updated Album')
    await page.click('button[type="submit"]')

    await expect(page.locator('.album-card__name').filter({ hasText: 'Updated Album' })).toBeVisible()
  })

  test('change album date moves card to different year group', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('.album-card')

    const card = page.locator('.album-card').filter({ hasText: 'Updated Album' })
    await card.hover()
    await card.locator('[aria-label="Edit album"]').click()
    await page.waitForSelector('dialog[open]')

    await page.fill('#modal-date', '2024-06-01')
    await page.click('button[type="submit"]')

    await page.waitForTimeout(500)

    // Card should now be in 2024 section
    const section2024 = page.locator('[data-year="2024"]')
    await expect(section2024).toBeVisible()
    await expect(section2024.locator('.album-card__name').filter({ hasText: 'Updated Album' })).toBeVisible()
  })

  test('creating album with empty name shows validation error', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('#new-album-btn')

    await page.click('#new-album-btn')
    await page.waitForSelector('dialog[open]')

    // Leave name empty, click submit
    await page.fill('#modal-name', '')
    await page.click('button[type="submit"]')

    // Dialog should still be open and error shown
    await expect(page.locator('dialog[open]')).toBeVisible()
    await expect(page.locator('.field-error')).toBeVisible()
  })
})

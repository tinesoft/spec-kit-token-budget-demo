import { test, expect } from '@playwright/test'

test.describe('Smoke Tests', () => {
  test('main page renders successfully', async ({ page }) => {
    await page.goto('http://localhost:5173/#/')

    // Wait for app to mount
    await page.waitForSelector('#app')

    // Page title should be set
    await expect(page).toHaveTitle('Photo Album Organizer')

    // App container should have content
    const app = page.locator('#app')
    await expect(app).not.toBeEmpty()
  })

  test('page load time is under 2000ms', async ({ page }) => {
    const startTime = Date.now()

    await page.goto('http://localhost:5173/#/')
    await page.waitForSelector('#app')

    const loadTime = Date.now() - startTime
    expect(loadTime).toBeLessThan(2000)
  })

  test('API returns JSON from /api/albums', async ({ page }) => {
    const response = await page.request.get('http://localhost:3000/api/albums')
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(Array.isArray(body)).toBe(true)
  })

  test('404 handler returns JSON error', async ({ page }) => {
    const response = await page.request.get('http://localhost:3000/api/nonexistent')
    expect(response.status()).toBe(404)
    const body = await response.json()
    expect(body).toHaveProperty('error')
  })
})

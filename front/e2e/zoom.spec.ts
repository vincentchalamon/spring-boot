import { expect, test } from '@playwright/test'

/** Réglage de taille de police du système (Android) ou du navigateur. */
test('police à 200 % : rien ne dépasse en largeur', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.fontSize = '200%'
    })
  })
  for (const path of [
    '/?type=SIDE_DISH&diet=LOW_FAT&maxCalories=300',
    '/recipes/risotto-aux-champignons?servings=50',
    '/recipes/risotto-aux-champignons/cook',
    '/settings',
    '/nulle-part',
  ]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.screen.width)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})

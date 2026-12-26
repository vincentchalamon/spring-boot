import { expect, type Page, test } from '@playwright/test'

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.screen.width)

/** Réglage de taille de police d'Android. */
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
    expect(await overflow(page), path).toBeLessThanOrEqual(0)
  }

  await page.goto('/?maxCalories=1000')
  await page.getByRole('button', { name: 'Filtres' }).click()
  expect(await overflow(page), 'filtres').toBeLessThanOrEqual(0)
  // L'échelle, elle, défile : elle s'ouvre sur le cran choisi.
  const box = await page.getByRole('radio', { name: '1000' }).boundingBox()
  expect(box?.x).toBeGreaterThanOrEqual(0)
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
})

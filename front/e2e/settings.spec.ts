import { expect, test } from '@playwright/test'

test("les unités US s'appliquent aux fiches et sont gardées", async ({ page }) => {
  await page.goto('/settings')
  await expect(page.getByRole('radio', { name: 'Métrique' })).toBeChecked()
  await page.getByRole('radio', { name: 'US' }).check()
  await page.goto('/recipes/cake-a-la-banane')
  await expect(page.getByText('Four : 350 °F')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'farine de blé' })).toContainText('7 oz')
  await page.goto('/settings')
  await expect(page.getByRole('radio', { name: 'US' })).toBeChecked()
})

test("le thème choisi remplace celui de l'appareil", async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/settings')
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(await background()).toBe('rgb(252, 253, 250)')
  await page.getByRole('radio', { name: 'Sombre' }).check()
  expect(await background()).toBe('rgb(18, 27, 22)')
  await page.getByRole('radio', { name: "Comme l'appareil" }).check()
  expect(await background()).toBe('rgb(252, 253, 250)')
})

test("pas d'éclair blanc : le thème est posé sans attendre l'application", async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/settings')
  await page.getByRole('radio', { name: 'Sombre' }).check()
  await page.route('**/assets/*.js', (route) => route.abort())
  await page.reload()
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 27, 22)')
})

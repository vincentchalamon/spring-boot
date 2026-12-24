import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import demo from '../public/demo/recipes.json' with { type: 'json' }

const cards = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 })
const search = (page: Page) => page.getByRole('searchbox', { name: 'Rechercher une recette' })

async function scrollToEnd(page: Page) {
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect(page.getByRole('button', { name: 'Afficher plus' })).toBeHidden({ timeout: 200 })
  }).toPass()
}

test('le défilement charge toutes les recettes, sans doublon', async ({ page }) => {
  await page.goto('/')
  await scrollToEnd(page)
  const titles = await cards(page).allTextContents()
  expect(titles.toSorted()).toEqual(demo.map(({ title }) => title).toSorted())
})

test("la recherche filtre pendant la frappe et se garde dans l'adresse", async ({ page }) => {
  await page.goto('/')
  await search(page).pressSequentially('framboise')
  await expect(cards(page)).toHaveText(['Verrine chocolat framboise'])
  await expect(page).toHaveURL('/?q=framboise')
  await page.reload()
  await expect(search(page)).toHaveValue('framboise')
  await expect(cards(page)).toHaveText(['Verrine chocolat framboise'])
})

test('aucun résultat : un bouton efface tout', async ({ page }) => {
  await page.goto('/?q=licorne&type=SAUCE')
  await expect(page.getByText('Aucune recette ne correspond')).toBeVisible()
  await page.getByRole('button', { name: 'Effacer les filtres' }).click()
  await expect(cards(page).first()).toBeVisible()
  await expect(search(page)).toHaveValue('')
  await expect(page).toHaveURL('/')
})

test('le panneau applique les filtres, puis chacun se retire', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Filtres' }).click()
  const panel = page.getByRole('dialog', { name: 'Filtres' })
  await panel.getByRole('checkbox', { name: 'Dessert' }).check()
  await panel.getByRole('checkbox', { name: 'Sans gluten' }).check()
  await panel.getByLabel('Maximum').fill('300')
  await panel.getByRole('button', { name: 'Voir les recettes' }).click()
  await expect(panel).toBeHidden()
  await expect(cards(page)).toHaveText(['Verrine chocolat framboise', 'Riz au lait'])

  await page.getByRole('button', { name: '300 kcal max' }).click()
  await expect(cards(page)).toHaveText(['Mousse au chocolat', 'Verrine chocolat framboise', 'Riz au lait'])
  await expect(page).toHaveURL('/?type=DESSERT&diet=GLUTEN_FREE')
})

test('fermer le panneau ne change rien et rend le focus', async ({ page }) => {
  await page.goto('/?type=SAUCE')
  const open = page.getByRole('button', { name: 'Filtres' })
  await open.click()
  const panel = page.getByRole('dialog', { name: 'Filtres' })
  await panel.getByRole('checkbox', { name: 'Dessert' }).check()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(page).toHaveURL('/?type=SAUCE')
  await expect(open).toBeFocused()

  await open.click()
  await expect(panel.getByRole('checkbox', { name: 'Dessert' })).not.toBeChecked()
  await expect(panel.getByRole('checkbox', { name: 'Sauce' })).toBeChecked()
})

test("au retour d'une fiche, la position est retrouvée", async ({ page }) => {
  await page.goto('/')
  await scrollToEnd(page)
  const last = cards(page).last()
  await last.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => window.scrollY)
  expect(before).toBeGreaterThan(1000)
  const title = await last.textContent()
  await last.click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title ?? '')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.goBack()
  await expect(last).toBeInViewport()
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(2)
})

test('retour en haut, par le bouton et par "Recettes"', async ({ page }) => {
  await page.goto('/?diet=VEGETARIAN')
  const up = page.getByRole('button', { name: 'Revenir en haut de la liste' })
  await expect(cards(page).first()).toBeVisible()
  await expect(up).toBeHidden()
  for (const target of [up, page.getByRole('link', { name: 'Recettes', exact: true })]) {
    await scrollToEnd(page)
    // Sur ordinateur, la navigation est en haut de la page : seul le bouton sert.
    if (!(await target.isVisible())) continue
    await target.click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await expect(up).toBeHidden()
    await expect(page).toHaveURL('/?diet=VEGETARIAN')
  }
})

test("recettes indisponibles : une page d'erreur, pas un écran vide", async ({ page }) => {
  await page.route('**/demo/recipes.json', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oups')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`liste et filtres accessibles, thème ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/?type=DESSERT&type=SNACK&recommended=true')
    await expect(cards(page).first()).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.getByRole('button', { name: 'Filtres' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}

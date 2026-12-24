import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

const RECIPE = '/recipes/pancakes-aux-noix'
const add = (page: Page) => page.getByRole('button', { name: 'Ajouter Pancakes aux noix aux favoris' })
const remove = (page: Page) => page.getByRole('button', { name: 'Retirer Pancakes aux noix des favoris' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const isLoaded = (image: Element) => (image as HTMLImageElement).naturalWidth > 0

/** Titre et présence de la photo de chaque favori réellement écrit : l'étoile, elle, s'allume avant. */
const saved = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const open = indexedDB.open('obi-wan-quinoa')
        open.onsuccess = () => {
          const all = open.result.transaction('favorites').objectStore('favorites').getAll()
          all.onsuccess = () => {
            open.result.close()
            resolve(all.result.map(({ recipe, photo }) => [recipe.title, !!photo]))
          }
        }
      }),
  )

async function save(page: Page) {
  await page.goto(RECIPE)
  await add(page).click()
  await expect(remove(page)).toBeVisible()
  await expect.poll(() => saved(page)).toEqual([['Pancakes aux noix', true]])
}

/** Attend que l'application soit gardée sur l'appareil, puis coupe le réseau. */
async function goOffline(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.context().setOffline(true)
}

test('un favori se lit et se cuisine sans connexion', async ({ page }) => {
  await page.goto('/favorites')
  await expect(page.getByText("Aucun favori pour l'instant.")).toBeVisible()

  await save(page)
  await page.goto('/favorites')
  await expect(page.locator('main img')).toHaveCount(1)

  await goOffline(page)
  await page.reload()
  await expect(page.getByText('Vous êtes hors-ligne. Vos favoris restent disponibles.')).toBeVisible()
  await expect.poll(() => page.locator('main img').evaluate(isLoaded)).toBe(true)
  await expect(page.locator('main img')).toHaveAttribute('src', /^blob:/)
  await page.getByRole('link', { name: 'Pancakes aux noix' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pancakes aux noix')
  await expect.poll(() => page.locator('main img').evaluate(isLoaded)).toBe(true)
  await page.getByRole('link', { name: 'Mode cuisine' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Mélanger la farine')
  await page.goBack()
  await page.getByRole('link', { name: 'Favoris' }).first().click()
  await expect(page).toHaveURL('/favorites')
})

test('retirer un favori, puis se raviser, même hors-ligne', async ({ page }) => {
  await save(page)
  await page.goto('/favorites')
  await goOffline(page)
  await remove(page).click()
  await add(page).click()
  await expect(remove(page)).toBeVisible()
  await expect.poll(() => saved(page)).toEqual([['Pancakes aux noix', true]])
  await page.reload()
  await expect.poll(() => page.locator('main img').evaluate(isLoaded)).toBe(true)

  await remove(page).click()
  await expect(add(page)).toBeVisible()
  await expect.poll(() => saved(page)).toEqual([])
  await page.reload()
  await expect(page.getByText("Aucun favori pour l'instant.")).toBeVisible()
})

test('la liste demande une connexion, et se recharge à son retour', async ({ page }) => {
  await page.goto('/settings')
  await goOffline(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hors-ligne')
  await expect(page.getByRole('link', { name: 'Voir les favoris' })).toBeVisible()
  await page.context().setOffline(false)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('On cuisine quoi ?')
})

test('une requête échoue sans que le navigateur se dise hors-ligne', async ({ page }) => {
  const title = page.getByRole('heading', { level: 1 })
  await page.goto('/settings')
  await page.route('**/demo/recipes.json', (route) => route.abort())
  await page.goto('/')
  await expect(title).toHaveText('Oups')
  await button(page, 'Réessayer').click()
  await expect(title).toHaveText('Oups')
  await page.unroute('**/demo/recipes.json')
  await button(page, 'Réessayer').click()
  await expect(title).toHaveText('On cuisine quoi ?')
})

test('après une erreur, la page se recharge au retour du réseau', async ({ page }) => {
  const title = page.getByRole('heading', { level: 1 })
  await page.route('**/demo/recipes.json', (route) => route.abort())
  await page.goto('/')
  await expect(title).toHaveText('Oups')
  await page.context().setOffline(true)
  await expect(title).toHaveText('Hors-ligne')
  await page.unroute('**/demo/recipes.json')
  await page.context().setOffline(false)
  await expect(title).toHaveText('On cuisine quoi ?')
})

test('la copie suit les changements de la recette', async ({ page }) => {
  await save(page)
  await page.route('**/demo/recipes.json', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replaceAll('Pancakes aux noix', 'Pancakes'),
    })
  })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pancakes')
  await expect.poll(() => saved(page)).toEqual([['Pancakes', true]])
  await page.goto('/favorites')
  await expect(page.getByRole('main')).toContainText('Pancakes')
  await expect(page.getByRole('main')).not.toContainText('noix')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`favoris accessibles, thème ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await save(page)
    await page.goto('/favorites')
    await goOffline(page)
    await expect(page.getByText('Vous êtes hors-ligne.')).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations).toEqual([])
  })
}

test('impression : la recette seule, en clair', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('settings', JSON.stringify({ theme: 'dark' }))
    window.print = () => document.body.setAttribute('data-printed', '')
  })
  await page.goto(`${RECIPE}?servings=2`)
  await page.getByRole('button', { name: 'Imprimer' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed')

  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('color', 'rgb(26, 43, 33)')
  await expect(page.getByText('125 g')).toBeVisible()
  await expect(page.getByText('2 portions')).toBeVisible()
  for (const hidden of ['Mode cuisine', 'Toutes les recettes', 'Réglages'])
    await expect(page.getByText(hidden)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Imprimer' })).toBeHidden()
})

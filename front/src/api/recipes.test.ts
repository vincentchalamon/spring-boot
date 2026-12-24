import { describe, expect, test } from 'vitest'
import demo from '../../public/demo/recipes.json'
import { parseQuery } from '../recipe/query'
import { matches, normalize } from './recipes'
import { DIETS, RECIPE_TYPES, type Recipe, UNITS } from './types'

const recipes = demo as Recipe[]

const find = (search: string) =>
  recipes.filter((recipe) => matches(recipe, parseQuery(new URLSearchParams(search)))).map(({ id }) => id)

describe('recherche et filtres', () => {
  test('sans filtre, tout correspond', () => {
    expect(find('')).toHaveLength(recipes.length)
  })

  test('la recherche ignore accents, majuscules et ligatures', () => {
    expect(normalize('Crème aux Œufs')).toBe('creme aux oeufs')
    expect(find('q=TABOULE')).toEqual(['taboule'])
    expect(find('q=oeufs')).toContain('mousse-au-chocolat')
  })

  test('la recherche porte sur le titre, les ingrédients et le contenant', () => {
    expect(find('q=risotto')).toEqual(['risotto-aux-champignons'])
    expect(find('q=muscade')).toEqual(['tarte-aux-poireaux'])
    expect(find('q=cocotte')).toEqual(['ratatouille'])
  })

  test('tous les mots cherchés sont présents', () => {
    expect(find('q=chocolat+framboise')).toEqual(['verrine-chocolat-framboise'])
    expect(find('q=chocolat+poireau')).toEqual([])
  })

  test("plusieurs types : l'un ou l'autre", () => {
    expect(find('type=SAUCE&type=DRINK')).toEqual([
      'smoothie-aux-fruits-rouges',
      'citronnade-a-la-menthe',
      'sauce-tomate',
      'pesto',
    ])
  })

  test('plusieurs régimes : tous à la fois', () => {
    expect(find('diet=VEGAN&diet=LOW_FAT&type=STARTER')).toEqual(['gaspacho'])
  })

  test('les calories incluent les bornes', () => {
    expect(find('minCalories=460&maxCalories=480')).toEqual([
      'risotto-aux-champignons',
      'poulet-roti-au-citron',
    ])
  })

  test('recommandées seulement', () => {
    const recommended = recipes.filter((recipe) => recipe.recommended).map(({ id }) => id)
    expect(find('recommended=true')).toEqual(recommended)
    expect(recommended).toContain('salade-de-quinoa')
  })
})

describe('données de démonstration', () => {
  test('les identifiants sont uniques', () => {
    expect(new Set(recipes.map(({ id }) => id)).size).toBe(recipes.length)
  })

  test.each(recipes)('$id respecte le contrat', (recipe) => {
    expect(RECIPE_TYPES).toContain(recipe.type)
    expect(DIETS).toEqual(expect.arrayContaining(recipe.diets))
    expect(recipe.servings).toBeGreaterThan(0)
    for (const { quantity } of recipe.ingredients) {
      if (!quantity) continue
      expect(UNITS).toContain(quantity.unit)
      expect(quantity.value).toBeGreaterThan(0)
    }
    for (const { text, duration } of recipe.steps) {
      // Une quantité ou une température écrite dans l'étape ne serait ni adaptée ni convertie.
      expect(text).not.toMatch(/\d/)
      if (duration) expect(duration).toMatch(/^PT(?=\d)(\d+H)?(\d+M)?$/)
    }
  })

  test('un plat vegan est végétarien et sans lactose', () => {
    for (const { id, diets } of recipes) {
      if (diets.includes('VEGAN')) {
        expect(diets, id).toEqual(expect.arrayContaining(['VEGETARIAN', 'LACTOSE_FREE']))
      }
    }
  })
})

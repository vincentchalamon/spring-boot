import { describe, expect, test } from 'vitest'
import { parseQuery } from '../recipe/query'
import { matches, normalize, recipes } from './recipes'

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
      'citronnade-a-la-menthe',
      'pesto',
      'sauce-tomate',
      'smoothie-aux-fruits-rouges',
    ])
  })

  test('plusieurs régimes : tous à la fois', () => {
    expect(find('diet=VEGAN&diet=LOW_FAT&type=STARTER')).toEqual(['gaspacho'])
  })

  test('les calories incluent les bornes', () => {
    expect(find('minCalories=460&maxCalories=480')).toEqual([
      'poulet-roti-au-citron',
      'risotto-aux-champignons',
    ])
  })

  test('recommandées seulement', () => {
    const recommended = recipes.filter((recipe) => recipe.recommended).map(({ id }) => id)
    expect(find('recommended=true')).toEqual(recommended)
    expect(recommended).toContain('salade-de-quinoa')
  })
})

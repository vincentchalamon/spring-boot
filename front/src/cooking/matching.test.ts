import { expect, test } from 'vitest'
import demo from '../../public/demo/recipes.json'
import type { Recipe } from '../api/types'
import { matchIngredients } from './matching'

const match = (names: string[], ...texts: string[]) =>
  matchIngredients(
    names.map((name) => ({ name })),
    texts.map((text) => ({ text })),
  ).map((found) => found.map(({ ingredient, partial }) => ingredient.name + (partial ? ' (au total)' : '')))

test('accents, pluriels et précisions du nom sont ignorés', () => {
  expect(match(['œufs', 'farine de blé'], "Ajouter l'oeuf et la farine.")).toEqual([
    ['œufs', 'farine de blé'],
  ])
})

test('le nom le plus complet gagne', () => {
  const names = ['lait de coco', 'coco râpée', 'sucre roux', 'sucre glace']
  expect(match(names, 'Verser le lait de coco.', 'Saupoudrer de sucre glace.')).toEqual([
    ['lait de coco'],
    ['sucre glace'],
  ])
})

test('au total : ingrédient cité deux fois, ou seulement en partie', () => {
  expect(match(['beurre', 'sel'], 'Fondre le beurre.', 'Ajouter le beurre et le sel.')).toEqual([
    ['beurre (au total)'],
    ['beurre (au total)', 'sel'],
  ])
  expect(match(['crème'], 'Verser la moitié de la crème.')).toEqual([['crème (au total)']])
})

test("non reconnu : rien, plutôt qu'une erreur", () => {
  expect(match(['œufs'], 'Monter les blancs en neige.')).toEqual([[]])
})

test('toutes les recettes de démonstration', async () => {
  const lines = (demo as Recipe[]).flatMap(({ title, ingredients, steps }) => [
    `# ${title}`,
    ...matchIngredients(ingredients, steps).map((found, index) =>
      `${index + 1}. ${steps[index]?.text}\n   ${found
        .map(({ ingredient, partial }) => ingredient.name + (partial ? ' (au total)' : ''))
        .join(', ')}`.trimEnd(),
    ),
    '',
  ])
  await expect(lines.join('\n')).toMatchFileSnapshot('./matching.snap.txt')
})

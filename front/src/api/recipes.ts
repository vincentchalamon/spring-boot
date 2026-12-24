import type { Recipe, RecipePage, RecipeQuery } from './types'

/*
 * Données de démonstration, filtrées en mémoire. Seul fichier à réécrire quand l'API existera :
 * `listRecipes` et `getRecipe` garderont la même signature.
 */

export const PAGE_SIZE = 10

let recipes: Promise<Recipe[]> | undefined

async function fetchRecipes(): Promise<Recipe[]> {
  const response = await fetch('/demo/recipes.json')
  if (!response.ok) throw new Error(`Recettes indisponibles (${response.status})`)
  return response.json()
}

function allRecipes(): Promise<Recipe[]> {
  recipes ??= fetchRecipes().catch((error) => {
    recipes = undefined
    throw error
  })
  return recipes
}

/** Sans accents ni majuscules, pour que "oeuf" trouve "Œuf". */
export function normalize(text: string): string {
  return text.toLowerCase().replaceAll('œ', 'oe').normalize('NFD').replace(/\p{M}/gu, '')
}

export function matches(recipe: Recipe, query: RecipeQuery): boolean {
  const { recommended, types, diets, minCalories = 0, maxCalories = Number.POSITIVE_INFINITY } = query
  const searched = normalize(
    [recipe.title, recipe.cookware, ...recipe.ingredients.map(({ name }) => name)].join('\n'),
  )
  return (
    (!recommended || recipe.recommended) &&
    (types.length === 0 || types.includes(recipe.type)) &&
    diets.every((diet) => recipe.diets.includes(diet)) &&
    recipe.calories >= minCalories &&
    recipe.calories <= maxCalories &&
    normalize(query.search)
      .split(/\s+/)
      .every((word) => searched.includes(word))
  )
}

export async function listRecipes(query: RecipeQuery, page: number): Promise<RecipePage> {
  const found = (await allRecipes()).filter((recipe) => matches(recipe, query))
  const end = (page + 1) * PAGE_SIZE
  return { items: found.slice(end - PAGE_SIZE, end), hasNext: found.length > end }
}

export async function getRecipe(id: string): Promise<Recipe | undefined> {
  return (await allRecipes()).find((recipe) => recipe.id === id)
}

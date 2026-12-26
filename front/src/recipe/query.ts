import { DIETS, RECIPE_TYPES, type RecipeQuery } from '../api/types'

/** Crans de l'échelle : chacun change vraiment le nombre de recettes trouvées. */
export const CALORIES = [300, 400, 500, 600, 800, 1000]

/** Filtres lus dans l'adresse. Les valeurs inconnues sont ignorées. */
export function parseQuery(params: URLSearchParams): RecipeQuery {
  const types = params.getAll('type')
  const diets = params.getAll('diet')
  return {
    search: params.get('q')?.trim() ?? '',
    recommended: params.get('recommended') === 'true',
    types: RECIPE_TYPES.filter((type) => types.includes(type)),
    diets: DIETS.filter((diet) => diets.includes(diet)),
    maxCalories: CALORIES.find((calories) => String(calories) === params.get('maxCalories')),
  }
}

export function toSearchParams(query: RecipeQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.search) params.set('q', query.search)
  if (query.recommended) params.set('recommended', 'true')
  for (const type of query.types) params.append('type', type)
  for (const diet of query.diets) params.append('diet', diet)
  if (query.maxCalories) params.set('maxCalories', String(query.maxCalories))
  return params
}

/** Ajoute la valeur si elle est absente, la retire sinon. */
export function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((other) => other !== value) : [...values, value]
}

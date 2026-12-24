import { DIETS, RECIPE_TYPES, type RecipeQuery } from '../api/types'

/** Filtres lus dans l'adresse. Les valeurs inconnues sont ignorées. */
export function parseQuery(params: URLSearchParams): RecipeQuery {
  const types = params.getAll('type')
  const diets = params.getAll('diet')
  return {
    search: params.get('q')?.trim() ?? '',
    recommended: params.get('recommended') === 'true',
    types: RECIPE_TYPES.filter((type) => types.includes(type)),
    diets: DIETS.filter((diet) => diets.includes(diet)),
    minCalories: parseCalories(params.get('minCalories')),
    maxCalories: parseCalories(params.get('maxCalories')),
  }
}

export function parseCalories(value: string | null): number | undefined {
  const calories = Number.parseInt(value ?? '', 10)
  return calories > 0 ? calories : undefined
}

export function toSearchParams(query: RecipeQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.search) params.set('q', query.search)
  if (query.recommended) params.set('recommended', 'true')
  for (const type of query.types) params.append('type', type)
  for (const diet of query.diets) params.append('diet', diet)
  if (query.minCalories) params.set('minCalories', String(query.minCalories))
  if (query.maxCalories) params.set('maxCalories', String(query.maxCalories))
  return params
}

/** Ajoute la valeur si elle est absente, la retire sinon. */
export function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((other) => other !== value) : [...values, value]
}

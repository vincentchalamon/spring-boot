/*
 * Types provisoires, en attendant le contrat OpenAPI de l'API.
 * Les noms et les codes sont ceux des classes Java de `recipe/`.
 */

export const RECIPE_TYPES = [
  'STARTER',
  'MAIN_COURSE',
  'SIDE_DISH',
  'DESSERT',
  'BREAKFAST',
  'SNACK',
  'DRINK',
  'SAUCE',
] as const
export type RecipeType = (typeof RECIPE_TYPES)[number]

export const DIETS = ['VEGETARIAN', 'VEGAN', 'GLUTEN_FREE', 'LACTOSE_FREE', 'LOW_FAT'] as const
export type Diet = (typeof DIETS)[number]

export const UNITS = [
  'GRAM',
  'MILLILITER',
  'TEASPOON',
  'TABLESPOON',
  'PIECE',
  'PINCH',
  'CLOVE',
  'SPRIG',
  'BRANCH',
  'LEAF',
  'SLICE',
  'BUNCH',
  'SACHET',
  'JAR',
] as const
export type Unit = (typeof UNITS)[number]

export type Quantity = { value: number; unit: Unit }
export type Ingredient = { name: string; precision?: string; quantity?: Quantity }

/**
 * `text` : sans quantité, elle ne suivrait pas les portions. Une température s'écrit "180 °C", l'affichage
 * la convertit. `duration` : durée ISO-8601, comme Jackson sérialise `java.time.Duration` ("PT15M").
 */
export type Step = { text: string; duration?: string }

/** `source` : page d'origine. `license` : "CC0", "Domaine public", "CC BY 4.0", "CC BY-SA 4.0"... */
export type PhotoCredit = { author?: string; license: string; source: string }

export type Recipe = {
  id: string
  title: string
  type: RecipeType
  diets: Diet[]
  servings: number
  /** Par portion. */
  calories: number
  cookware?: string
  /** En degrés Celsius. */
  ovenTemperature?: number
  ingredients: Ingredient[]
  steps: Step[]
  tips?: string
  image?: string
  photo?: PhotoCredit
  recommended: boolean
}

export type RecipeSummary = Pick<Recipe, 'id' | 'title' | 'type' | 'calories' | 'image' | 'recommended'>

export type RecipeQuery = {
  search: string
  recommended: boolean
  /** L'un ou l'autre. */
  types: RecipeType[]
  /** Tous à la fois. */
  diets: Diet[]
  minCalories?: number
  maxCalories?: number
}

/** Comme un `Slice` de Spring Data : pas de total, seulement s'il reste une page. */
export type RecipePage = { items: RecipeSummary[]; hasNext: boolean }

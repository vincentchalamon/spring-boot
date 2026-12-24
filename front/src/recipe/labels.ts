import type { Diet, RecipeType } from '../api/types'

export const TYPE_LABELS: Record<RecipeType, string> = {
  STARTER: 'Entrée',
  MAIN_COURSE: 'Plat',
  SIDE_DISH: 'Accompagnement',
  DESSERT: 'Dessert',
  BREAKFAST: 'Petit-déjeuner',
  SNACK: 'Goûter',
  DRINK: 'Boisson',
  SAUCE: 'Sauce',
}

export const DIET_LABELS: Record<Diet, string> = {
  VEGETARIAN: 'Végétarien',
  VEGAN: 'Vegan',
  GLUTEN_FREE: 'Sans gluten',
  LACTOSE_FREE: 'Sans lactose',
  LOW_FAT: 'Pauvre en graisses',
}

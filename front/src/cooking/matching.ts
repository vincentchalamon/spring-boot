import { normalize } from '../api/recipes'
import type { Ingredient, Step } from '../api/types'

/** `partial` : la quantité affichée est celle de toute la recette, pas seulement de cette étape. */
export type StepIngredient = { ingredient: Ingredient; partial: boolean }

const IGNORED = new Set(
  'de du des la le les au aux et en l d un une pour sans avec petit petite gros grosse frais fraiche'.split(
    ' ',
  ),
)
/** "Saler et poivrer" cite le sel et le poivre. */
const VERBS: Record<string, string> = { saler: 'sel', poivrer: 'poivre' }
const PARTIAL = /\b(moitie|reste|restante?s?|partie|premiere?s?|derniere?s?)\b/

/**
 * Ingrédients cités dans chaque étape, en comparant les mots. Ce qui n'est pas reconnu n'apparaît pas :
 * une quantité peut manquer, elle n'est pas fausse. Entre "beurre, pour la pâte" et "beurre, pour le
 * caramel", c'est la précision citée dans l'étape qui départage.
 */
export function matchIngredients(ingredients: Ingredient[], steps: Step[]): StepIngredient[][] {
  const names = ingredients.map(({ name }) => words(name))
  const matches = steps.map(({ text }) => {
    const stepWords = new Set(words(text))
    const found = names.map((name) => name.filter((word) => stepWords.has(word)))
    const cited = ingredients.filter((_, index) =>
      // "lait" ne désigne pas le "lait de coco" si le "lait de coco" est cité en entier.
      found[index]?.some(
        (word) =>
          !found.some(
            (other, i) => i !== index && other.includes(word) && other.length > (found[index]?.length ?? 0),
          ),
      ),
    )
    const isPrecise = ({ precision = '' }: Ingredient) => words(precision).some((word) => stepWords.has(word))
    return cited.filter(
      (ingredient) =>
        isPrecise(ingredient) || !cited.some((other) => other.name === ingredient.name && isPrecise(other)),
    )
  })

  return matches.map((found, index) =>
    found.map((ingredient) => ({
      ingredient,
      partial:
        PARTIAL.test(normalize(steps[index]?.text ?? '')) ||
        matches.filter((others) => others.includes(ingredient)).length > 1,
    })),
  )
}

function words(text: string): string[] {
  return normalize(text)
    .split(/[^a-z]+/)
    .filter((word) => word && !IGNORED.has(word))
    .map((word) => VERBS[word] ?? (word.length > 3 ? word.replace(/[sx]$/, '') : word))
}

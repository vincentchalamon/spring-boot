import { type DBSchema, type IDBPDatabase, openDB } from 'idb'
import type { Recipe } from '../api/types'
import { createValue } from '../app/store'

/** Copie complète de la recette, photo comprise : elle s'ouvre sans connexion. */
export type Favorite = { recipe: Recipe; photo?: Blob; savedAt: number }

interface Database extends DBSchema {
  favorites: { key: string; value: Favorite }
}

export const favorites = createValue<Favorite[]>([])

const database = openDB<Database>('obi-wan-quinoa', 1, {
  upgrade: (db) => {
    db.createObjectStore('favorites', { keyPath: 'recipe.id' })
  },
})

/** Terminé quand les favoris sont lus. Sans IndexedDB (navigation privée), la liste reste vide. */
export const favoritesReady = database
  .then((db) => db.getAll('favorites'))
  .then((saved) => favorites.set(saved.sort(byDate)))
  .catch(() => {})

export function findFavorite(id: string): Favorite | undefined {
  return favorites.get().find(({ recipe }) => recipe.id === id)
}

export function putFavorite(favorite: Favorite): Promise<void> {
  const others = favorites.get().filter(({ recipe }) => recipe.id !== favorite.recipe.id)
  return change([...others, favorite].sort(byDate), (db) => db.put('favorites', favorite))
}

export function removeFavorite(id: string): Promise<void> {
  return change(
    favorites.get().filter(({ recipe }) => recipe.id !== id),
    (db) => db.delete('favorites', id),
  )
}

/** L'écran change tout de suite, dans l'ordre des gestes. Si l'écriture échoue, il revient en arrière. */
async function change(next: Favorite[], write: (db: IDBPDatabase<Database>) => Promise<unknown>) {
  const previous = favorites.get()
  favorites.set(next)
  try {
    await write(await database)
  } catch (error) {
    favorites.set(previous)
    throw error
  }
}

function byDate(a: Favorite, b: Favorite): number {
  return b.savedAt - a.savedAt
}

/** La recette d'abord, la photo ensuite : l'étoile n'attend pas le téléchargement. */
export async function saveFavorite(recipe: Recipe, savedAt = Date.now()) {
  await putFavorite({ recipe, savedAt })
  // Demande au navigateur de ne pas effacer ces données quand il manque de place.
  navigator.storage?.persist().catch(() => {})
  const photo = await fetchPhoto(recipe)
  if (photo && findFavorite(recipe.id)) await putFavorite({ recipe, photo, savedAt })
}

async function fetchPhoto({ image }: Recipe): Promise<Blob | undefined> {
  if (!image) return
  try {
    const response = await fetch(image)
    if (response.ok) return await response.blob()
  } catch {
    // Hors-ligne : le favori est gardé sans photo, et complété à la prochaine visite.
  }
}

/** La recette a changé, ou sa photo manque : la copie est mise à jour. */
export async function refreshFavorite(recipe: Recipe) {
  const favorite = findFavorite(recipe.id)
  if (!favorite) return
  const complete = favorite.photo || !recipe.image
  if (complete && JSON.stringify(favorite.recipe) === JSON.stringify(recipe)) return
  // Même photo : elle est gardée, sans nouveau téléchargement qui pourrait échouer.
  if (favorite.photo && favorite.recipe.image === recipe.image) await putFavorite({ ...favorite, recipe })
  else await saveFavorite(recipe, favorite.savedAt)
}

const urls = new WeakMap<Blob, string>()

/** Recette d'un favori, avec sa photo lue sur l'appareil. */
export function toRecipe({ recipe, photo }: Favorite): Recipe {
  if (photo && !urls.has(photo)) urls.set(photo, URL.createObjectURL(photo))
  return { ...recipe, image: photo && urls.get(photo) }
}

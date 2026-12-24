import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../app/PageHeader'
import { useOnline } from '../app/useOnline'
import { TYPE_LABELS } from '../recipe/labels'
import { RecipePhoto } from '../recipe/RecipePhoto'
import { FavoriteButton } from './FavoriteButton'
import {
  type Favorite,
  favorites,
  favoritesReady,
  putFavorite,
  refreshFavorite,
  removeFavorite,
  toRecipe,
} from './favorites'

export async function favoritesLoader() {
  await favoritesReady
  // Une photo n'a pas pu être téléchargée : nouvel essai.
  for (const { recipe } of favorites.get()) refreshFavorite(recipe).catch(() => {})
  return null
}

export function FavoritesPage() {
  const online = useOnline()
  // Liste figée à l'ouverture : une recette retirée par erreur reste là, son étoile permet de la remettre.
  const [shown] = useState(favorites.get)

  return (
    <>
      <PageHeader title="Favoris" />
      {!online && (
        <p role="status" className="bg-sun px-4 py-4 font-semibold text-[1.0625rem] text-ink md:px-16">
          Vous êtes hors-ligne. Vos favoris restent disponibles.
        </p>
      )}
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-16 lg:py-10">
        {shown.length > 0 ? (
          <ul className="grid gap-5 lg:grid-cols-2 lg:gap-x-12">
            {shown.map((favorite) => (
              <FavoriteRow key={favorite.recipe.id} favorite={favorite} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-5 text-lg">
            <p>
              Aucun favori pour l'instant. Touchez l'étoile d'une recette pour la garder ici, même hors-ligne.
            </p>
            <Link to="/" className="flex min-h-12 items-center rounded-full bg-sun px-6 font-bold text-ink">
              Voir les recettes
            </Link>
          </div>
        )}
      </main>
    </>
  )
}

function FavoriteRow({ favorite }: { favorite: Favorite }) {
  const { id, title, type, calories } = favorite.recipe

  return (
    <li className="flex flex-wrap items-center gap-3.5">
      <Link
        to={`/recipes/${id}`}
        state={{ fromParent: true, fromFavorites: true }}
        className="group flex min-w-0 flex-1 items-center gap-3.5"
      >
        <span className="relative size-24 shrink-0 overflow-hidden rounded-2xl">
          <RecipePhoto recipe={toRecipe(favorite)} small />
        </span>
        <span className="min-w-0">
          <span className="block font-bold text-[1.1875rem] leading-tight group-hover:underline">
            {title}
          </span>
          <span className="block text-[0.9375rem] text-muted">
            {TYPE_LABELS[type]}, {calories}&nbsp;kcal
          </span>
        </span>
      </Link>
      <FavoriteButton
        id={id}
        title={title}
        onAdd={() => putFavorite(favorite)}
        onRemove={() => removeFavorite(id)}
      />
    </li>
  )
}

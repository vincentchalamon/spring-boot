import { useState } from 'react'
import { IconButton } from '../app/IconButton'
import { favorites } from './favorites'

type Props = { id: string; title: string; onAdd: () => Promise<void>; onRemove: () => Promise<void> }

export function FavoriteButton({ id, title, onAdd, onRemove }: Props) {
  const [failed, setFailed] = useState(false)
  const isFavorite = favorites.use().some(({ recipe }) => recipe.id === id)

  async function toggle() {
    setFailed(false)
    try {
      await (isFavorite ? onRemove() : onAdd())
    } catch {
      setFailed(true)
    }
  }

  return (
    <>
      <IconButton
        label={isFavorite ? `Retirer ${title} des favoris` : `Ajouter ${title} aux favoris`}
        filled={isFavorite}
        path="M12 3.4l2.65 5.4 5.95.87-4.3 4.2 1.02 5.93L12 17l-5.32 2.8 1.02-5.93-4.3-4.2 5.95-.87z"
        onClick={toggle}
      />
      {failed && (
        <p role="alert" className="basis-full">
          Favori non enregistré : le stockage de l'appareil est plein ou interdit.
        </p>
      )}
    </>
  )
}

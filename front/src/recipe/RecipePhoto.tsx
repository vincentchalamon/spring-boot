import type { RecipeSummary, RecipeType } from '../api/types'
import { TYPE_LABELS } from './labels'

const SWEET: RecipeType[] = ['DESSERT', 'BREAKFAST', 'SNACK', 'DRINK']

/** Remplit son parent. Sans photo : un aplat avec le type de plat. */
export function RecipePhoto({ recipe: { image, type } }: { recipe: Pick<RecipeSummary, 'image' | 'type'> }) {
  if (image) {
    return <img src={image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
  }
  return (
    <span
      aria-hidden="true"
      className={`absolute inset-0 flex items-end p-3.5 font-extrabold font-title text-2xl leading-none tracking-tight lg:text-[1.625rem] ${
        SWEET.includes(type) ? 'bg-sun text-ink' : 'bg-brand text-sun'
      }`}
    >
      <span className="min-w-0 hyphens-auto break-words">{TYPE_LABELS[type]}</span>
    </span>
  )
}

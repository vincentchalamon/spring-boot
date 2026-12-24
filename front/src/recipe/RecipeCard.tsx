import { Link } from 'react-router'
import type { RecipeSummary, RecipeType } from '../api/types'
import { TYPE_LABELS } from './labels'

const SWEET: RecipeType[] = ['DESSERT', 'BREAKFAST', 'SNACK', 'DRINK']

type Props = { recipe: RecipeSummary; featured?: boolean }

export function RecipeCard({ recipe, featured = false }: Props) {
  const { id, title, type, calories, recommended } = recipe

  return (
    <Link
      to={`/recipes/${id}`}
      className={`group flex h-full flex-col ${featured ? 'gap-3' : 'gap-2'} hover:text-accent`}
    >
      <div
        className={
          featured
            ? 'relative aspect-[12/11] grow overflow-hidden rounded-[1.25rem] sm:aspect-video lg:aspect-auto lg:rounded-3xl'
            : 'relative aspect-square overflow-hidden rounded-2xl sm:aspect-[4/3] lg:aspect-[7/6] lg:rounded-[1.125rem]'
        }
      >
        <Photo recipe={recipe} />
      </div>
      <div
        className={
          featured ? 'flex flex-wrap items-center gap-x-3 gap-y-2' : 'flex flex-col items-start gap-2'
        }
      >
        <h2
          className={
            featured
              ? 'font-extrabold font-title text-[1.75rem] leading-[1.05] tracking-tight lg:text-[2.5rem]'
              : 'font-bold text-[1.0625rem] leading-tight lg:text-xl'
          }
        >
          {title}
        </h2>
        {recommended && (
          <span className="rounded-full bg-sun px-3 py-1 font-bold text-ink text-sm">Recommandée</span>
        )}
      </div>
      <p
        className={`text-muted ${featured ? 'text-[0.9375rem] lg:text-[1.0625rem]' : 'text-sm lg:text-base'}`}
      >
        {TYPE_LABELS[type]}, {calories}&nbsp;kcal{featured && ' par portion'}
      </p>
    </Link>
  )
}

/** Sans photo : un aplat avec le type de plat. */
function Photo({ recipe: { image, type } }: { recipe: RecipeSummary }) {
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

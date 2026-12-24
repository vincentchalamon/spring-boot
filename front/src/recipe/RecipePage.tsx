import {
  data,
  Link,
  type LoaderFunctionArgs,
  type ShouldRevalidateFunctionArgs,
  useLoaderData,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router'
import { getRecipe } from '../api/recipes'
import type { Ingredient, Recipe, Step } from '../api/types'
import { settings } from '../settings/settings'
import { formatDuration, parseDuration } from './duration'
import { describeDiets, TYPE_LABELS } from './labels'
import { formatQuantity, formatTemperature, scale } from './quantity'
import { RecipePhoto } from './RecipePhoto'
import { TimerIcon } from './TimerIcon'

export async function recipeLoader({ params }: LoaderFunctionArgs) {
  const recipe = await getRecipe(params.id ?? '')
  if (!recipe) throw data(null, { status: 404 })
  return recipe
}

/** Changer le nombre de portions ne recharge pas la recette. */
export function recipeShouldRevalidate({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname !== nextUrl.pathname
}

const MAX_SERVINGS = 50

export function RecipePage() {
  const recipe = useLoaderData<typeof recipeLoader>()
  const { units } = settings.use()
  const { title, type, diets, calories, cookware, ovenTemperature, steps } = recipe

  return (
    <main className="lg:grid lg:grid-cols-[minmax(0,58fr)_minmax(0,70fr)]">
      <title>{`${title} - Obi-Wan Quinoa`}</title>
      <div className="relative h-[min(23.75rem,45dvh)] lg:h-auto lg:min-h-150">
        <RecipePhoto recipe={recipe} />
        {/* Dans l'APK, la photo passe sous l'heure et la batterie : un voile les garde lisibles. */}
        <div className="absolute inset-x-0 top-0 h-(--safe-top) bg-ink/60" />
      </div>
      <header className="flex flex-col justify-between gap-7 bg-brand px-4 py-6 text-white md:px-16 lg:py-10">
        <BackLink />
        <div className="flex flex-col gap-4.5">
          <p className="font-semibold text-lg text-sun">
            {[TYPE_LABELS[type], ...describeDiets(diets)].join(', ')}
          </p>
          <h1
            tabIndex={-1}
            className="text-balance break-words font-extrabold font-title text-[clamp(2.75rem,6.2vw,5.25rem)] leading-[0.95] tracking-tight outline-none"
          >
            {title}
          </h1>
          <p className="text-brand-muted text-lg">
            {[
              `${calories} kcal par portion`,
              cookware && `Contenant : ${cookware}`,
              ovenTemperature && `Four : ${formatTemperature(ovenTemperature, units)}`,
            ]
              .filter(Boolean)
              .join('. ')}
            .
          </p>
        </div>
      </header>
      <Ingredients recipe={recipe} />
      <section aria-labelledby="steps" className="flex flex-col gap-6 px-4 py-9 md:px-16 lg:py-11">
        <h2 id="steps" className="font-extrabold font-title text-[2.125rem] leading-none">
          Préparation
        </h2>
        <ol className="flex flex-col gap-6 text-lg">
          {steps.map((step, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: les étapes n'ont pas d'identifiant et ne changent pas d'ordre
            <StepRow key={index} step={step} number={index + 1} />
          ))}
        </ol>
      </section>
    </main>
  )
}

/** Depuis la liste, revenir en arrière : filtres et position sont retrouvés. */
function BackLink() {
  const { state } = useLocation()
  const navigate = useNavigate()

  return (
    <Link
      to="/"
      onClick={(event) => {
        if (!state?.fromList) return
        event.preventDefault()
        navigate(-1)
      }}
      className="flex min-h-11 items-center self-start font-semibold hover:underline"
    >
      <span aria-hidden="true">←&nbsp;</span>Toutes les recettes
    </Link>
  )
}

function Ingredients({ recipe }: { recipe: Recipe }) {
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const servings = parseServings(params.get('servings')) ?? recipe.servings

  function change(next: number) {
    setParams(next === recipe.servings ? {} : { servings: String(next) }, {
      replace: true,
      preventScrollReset: true,
      state,
    })
  }

  return (
    <section
      aria-labelledby="ingredients"
      className="flex flex-col gap-5 bg-panel px-4 py-9 md:px-16 lg:px-12 lg:py-11"
    >
      <h2
        id="ingredients"
        className="font-extrabold font-title text-[2.125rem] text-panel-title leading-none"
      >
        Ingrédients
      </h2>
      <div className="flex items-center gap-3">
        <ServingsButton
          label="Une portion de moins"
          disabled={servings <= 1}
          onClick={() => change(servings - 1)}
        >
          −
        </ServingsButton>
        <output className="font-bold text-lg">
          {servings} {servings > 1 ? 'portions' : 'portion'}
        </output>
        <ServingsButton
          label="Une portion de plus"
          disabled={servings >= MAX_SERVINGS}
          onClick={() => change(servings + 1)}
        >
          +
        </ServingsButton>
      </div>
      <ul className="text-lg">
        {recipe.ingredients.map((ingredient, index) => (
          <IngredientRow
            // biome-ignore lint/suspicious/noArrayIndexKey: les ingrédients n'ont pas d'identifiant et ne changent pas d'ordre
            key={index}
            ingredient={ingredient}
            servings={servings}
            recipeServings={recipe.servings}
          />
        ))}
      </ul>
      {servings !== recipe.servings && (
        <p className="text-[0.9375rem]">
          Recette prévue pour {recipe.servings} {recipe.servings > 1 ? 'portions' : 'portion'} : les durées et
          le contenant ne changent pas.
        </p>
      )}
    </section>
  )
}

function parseServings(value: string | null): number | undefined {
  const servings = Number(value)
  return Number.isInteger(servings) && servings >= 1 && servings <= MAX_SERVINGS ? servings : undefined
}

type ServingsButtonProps = { label: string; disabled: boolean; onClick: () => void; children: string }

function ServingsButton({ label, disabled, onClick, children }: ServingsButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className="flex size-11 items-center justify-center rounded-full bg-panel-title font-semibold text-[1.375rem] text-panel leading-none aria-disabled:opacity-40"
    >
      {children}
    </button>
  )
}

type IngredientRowProps = { ingredient: Ingredient; servings: number; recipeServings: number }

function IngredientRow({
  ingredient: { name, precision, quantity },
  servings,
  recipeServings,
}: IngredientRowProps) {
  const { units } = settings.use()

  return (
    <li className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-panel-line border-t py-3 leading-snug">
      <span className="font-bold">
        {quantity && formatQuantity(scale(quantity, servings, recipeServings), units)}
      </span>
      <span>
        {name}
        {precision && <span className="text-panel-muted">, {precision}</span>}
      </span>
    </li>
  )
}

function StepRow({ step: { text, duration }, number }: { step: Step; number: number }) {
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 md:grid-cols-[2.75rem_minmax(0,1fr)_auto]">
      <span aria-hidden="true" className="font-extrabold font-title text-3xl text-accent leading-7">
        {number}
      </span>
      <p>{text}</p>
      {duration && (
        <span className="col-start-2 flex min-h-11 items-center gap-2 self-start justify-self-start rounded-full bg-tint pr-4 pl-3.5 font-bold text-accent text-base md:col-start-3 md:-my-2">
          <TimerIcon />
          {formatDuration(parseDuration(duration))}
        </span>
      )}
    </li>
  )
}

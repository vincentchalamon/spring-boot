import {
  data,
  Link,
  type LoaderFunctionArgs,
  type ShouldRevalidateFunctionArgs,
  useLoaderData,
  useLocation,
  useSearchParams,
} from 'react-router'
import { getRecipe } from '../api/recipes'
import type { Ingredient, Recipe, Step } from '../api/types'
import { BackLink } from '../app/BackLink'
import { PageTitle } from '../app/PageTitle'
import { formatClock } from '../cooking/formatClock'
import { cooking, launchTimer, useStepTimer } from '../cooking/state'
import { FavoriteButton } from '../favorites/FavoriteButton'
import { settings } from '../settings/settings'
import { describeDuration, formatDuration, parseDuration } from './duration'
import { describeDiets, TYPE_LABELS } from './labels'
import { PhotoCredit } from './PhotoCredit'
import { formatQuantity, formatTemperature, formatText, scale } from './quantity'
import { RecipePhoto } from './RecipePhoto'
import { formatServings, MAX_SERVINGS, useServings } from './servings'
import { TimerIcon } from './TimerIcon'

export async function recipeLoader({ params: { id = '' } }: LoaderFunctionArgs): Promise<Recipe> {
  const recipe = await getRecipe(id)
  if (!recipe) throw data(null, { status: 404 })
  return recipe
}

/** Changer le nombre de portions ne recharge pas la recette. */
export function recipeShouldRevalidate({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname !== nextUrl.pathname
}

export function RecipePage() {
  const recipe = useLoaderData<typeof recipeLoader>()
  const { state } = useLocation()
  const { units } = settings.use()
  const { title, type, diets, calories, cookware, ovenTemperature, steps, tips, photo } = recipe

  return (
    <main className="lg:grid lg:grid-cols-[minmax(0,58fr)_minmax(0,70fr)]">
      <PageTitle>{title}</PageTitle>
      <div className="relative h-[min(23.75rem,45dvh)] lg:h-auto lg:min-h-150">
        <RecipePhoto recipe={recipe} />
        {/* La photo passe sous l'heure et la batterie : un voile les garde lisibles. */}
        <div className="absolute inset-x-0 top-0 h-(--safe-top) bg-ink/60" />
      </div>
      <header className="flex flex-col justify-between gap-7 bg-brand px-4 py-6 text-white md:px-16 lg:py-10">
        <div>
          {state?.fromFavorites ? (
            <BackLink to="/favorites">Favoris</BackLink>
          ) : (
            <BackLink to="/">Toutes les recettes</BackLink>
          )}
        </div>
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
          <ul className="text-brand-muted text-lg leading-snug">
            <li>Durée : {describeDuration(recipe)}</li>
            <li>{calories} kcal par portion</li>
            {cookware && <li>Contenant : {cookware}</li>}
            {ovenTemperature && <li>Four : {formatTemperature(ovenTemperature, units)}</li>}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <CookLink recipe={recipe} />
            <FavoriteButton recipe={recipe} />
          </div>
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
            <StepRow key={index} recipe={recipe} step={step} index={index} />
          ))}
        </ol>
        {tips && (
          <>
            <h2 className="mt-3 font-extrabold font-title text-[2.125rem] leading-none">Conseils</h2>
            <p className="whitespace-pre-line text-lg">{formatText(tips, units)}</p>
          </>
        )}
        {photo && <PhotoCredit photo={photo} />}
      </section>
    </main>
  )
}

function CookLink({ recipe }: { recipe: Recipe }) {
  const { search } = useLocation()
  const session = cooking.use().sessions[recipe.id]

  return (
    <Link
      to={{ pathname: `/recipes/${recipe.id}/cook`, search }}
      state={{ fromParent: true }}
      className="flex min-h-13 items-center self-start rounded-full bg-sun px-6.5 py-2 font-bold text-[1.0625rem] text-ink"
    >
      {session ? `Reprendre à l'étape ${session.step + 1}` : 'Mode cuisine'}
    </Link>
  )
}

function Ingredients({ recipe }: { recipe: Recipe }) {
  const { state } = useLocation()
  const [, setParams] = useSearchParams()
  const { servings, initial } = useServings(recipe)

  function change(next: number) {
    setParams(next === initial ? {} : { servings: String(next) }, {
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
        <output className="font-bold text-lg">{formatServings(servings)}</output>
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
          Recette prévue pour {formatServings(recipe.servings)} : les durées et le contenant ne changent pas.
        </p>
      )}
    </section>
  )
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

type StepRowProps = { recipe: Recipe; step: Step; index: number }

function StepRow({ recipe, step: { text, duration }, index }: StepRowProps) {
  const { units } = settings.use()

  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 md:grid-cols-[2.75rem_minmax(0,1fr)_auto]">
      <span aria-hidden="true" className="font-extrabold font-title text-3xl text-accent leading-7">
        {index + 1}
      </span>
      <p>{formatText(text, units)}</p>
      {duration && (
        <StepTimer recipe={recipe} step={index} duration={formatDuration(parseDuration(duration))} />
      )}
    </li>
  )
}

type StepTimerProps = { recipe: Recipe; step: number; duration: string }

function StepTimer({ recipe, step, duration }: StepTimerProps) {
  const running = useStepTimer(recipe.id, step)
  const { servings } = useServings(recipe)

  return (
    <button
      type="button"
      aria-label={running ? undefined : `Lancer un minuteur de ${duration}`}
      aria-disabled={!!running}
      onClick={running ? undefined : () => launchTimer(recipe, step, servings)}
      className="col-start-2 flex min-h-11 items-center gap-2 self-start justify-self-start rounded-full bg-tint pr-4 pl-3.5 font-bold text-accent text-base tabular-nums md:col-start-3 md:-my-2"
    >
      <TimerIcon />
      {running ? formatClock(running.left) : duration}
    </button>
  )
}

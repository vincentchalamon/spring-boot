import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { DIETS, RECIPE_TYPES, type RecipeQuery } from '../api/types'
import { DIET_LABELS, TYPE_LABELS } from './labels'
import { parseCalories, toggle } from './query'

type Props = { query: RecipeQuery; onApply: (query: RecipeQuery) => void; onClose: () => void }

/** Les choix ne s'appliquent qu'avec "Voir les recettes". */
export function FilterPanel({ query, onApply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [recommended, setRecommended] = useState(query.recommended)
  const [types, setTypes] = useState(query.types)
  const [diets, setDiets] = useState(query.diets)
  const [minCalories, setMinCalories] = useState(String(query.minCalories ?? ''))
  const [maxCalories, setMaxCalories] = useState(String(query.maxCalories ?? ''))

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  function clear() {
    setRecommended(false)
    setTypes([])
    setDiets([])
    setMinCalories('')
    setMaxCalories('')
  }

  function apply(event: FormEvent) {
    event.preventDefault()
    onApply({
      ...query,
      recommended,
      types,
      diets,
      minCalories: parseCalories(minCalories),
      maxCalories: parseCalories(maxCalories),
    })
    dialog.current?.close()
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      closedby="any"
      aria-labelledby="filters-title"
      className="m-0 size-full max-h-none max-w-none bg-ground text-text backdrop:bg-ink/60 md:ml-auto md:max-w-md"
    >
      <form onSubmit={apply} className="flex min-h-full flex-col">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-brand px-4 pt-[calc(var(--safe-top)+0.625rem)] pb-2.5 text-white">
          <h2 id="filters-title" className="font-extrabold font-title text-[1.75rem] leading-none">
            Filtres
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="min-h-11 rounded-full border-[1.5px] border-brand-line px-4 font-semibold"
          >
            Fermer
          </button>
        </div>
        <div className="flex grow flex-col gap-6.5 px-4 py-5.5">
          <Group title="Sélection">
            <Choice checked={recommended} onChange={() => setRecommended(!recommended)}>
              Recommandées
            </Choice>
          </Group>
          <Group title="Type de repas">
            {RECIPE_TYPES.map((type) => (
              <Choice
                key={type}
                checked={types.includes(type)}
                onChange={() => setTypes(toggle(types, type))}
              >
                {TYPE_LABELS[type]}
              </Choice>
            ))}
          </Group>
          <Group title="Régime">
            {DIETS.map((diet) => (
              <Choice
                key={diet}
                checked={diets.includes(diet)}
                onChange={() => setDiets(toggle(diets, diet))}
              >
                {DIET_LABELS[diet]}
              </Choice>
            ))}
          </Group>
          <Group title="Calories par portion">
            <Calories label="Minimum" value={minCalories} onChange={setMinCalories} />
            <Calories label="Maximum" value={maxCalories} onChange={setMaxCalories} min={minCalories} />
          </Group>
        </div>
        <div className="sticky bottom-0 flex gap-3 border-line border-t bg-surface px-4 pt-3 pb-[calc(var(--safe-bottom)+1rem)]">
          <button
            type="button"
            onClick={clear}
            className="min-h-14 rounded-full border-[1.5px] border-control px-5 font-semibold text-[1.0625rem]"
          >
            Effacer
          </button>
          <button
            type="submit"
            className="min-h-14 grow rounded-full bg-accent px-5 font-bold text-ground text-lg"
          >
            Voir les recettes
          </button>
        </div>
      </form>
    </dialog>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-bold text-lg">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

type ChoiceProps = { checked: boolean; onChange: () => void; children: ReactNode }

function Choice({ checked, onChange, children }: ChoiceProps) {
  return (
    <label className="relative flex min-h-11 items-center rounded-full border-[1.5px] border-control bg-field px-4 font-semibold has-checked:border-accent has-checked:bg-accent has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-sun has-focus-visible:outline-offset-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      {checked && (
        <span aria-hidden="true" className="mr-1.5">
          ✓
        </span>
      )}
      {children}
    </label>
  )
}

type CaloriesProps = { label: string; value: string; min?: string; onChange: (value: string) => void }

function Calories({ label, value, min = '0', onChange }: CaloriesProps) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-muted">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-[0.875rem] border-[1.5px] border-control bg-field px-3.5 font-semibold text-lg text-text"
      />
    </label>
  )
}

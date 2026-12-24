import type { ReactNode } from 'react'
import { PageHeader } from '../app/PageHeader'
import { formatQuantity, formatTemperature, type UnitSystem } from '../recipe/quantity'
import { settings, type Theme } from './settings'

const UNITS: { value: UnitSystem; label: string }[] = [
  { value: 'metric', label: 'Métrique' },
  { value: 'us', label: 'US' },
]

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: "Comme l'appareil" },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
]

export function SettingsPage() {
  const { units, theme } = settings.use()

  return (
    <>
      <PageHeader title="Réglages" />
      <main className="mx-auto max-w-7xl px-4 py-6.5 md:px-16 lg:py-10">
        <div className="flex max-w-xl flex-col gap-7">
          <Group title="Unités de mesure">
            {UNITS.map(({ value, label }) => (
              <Option
                key={value}
                name="units"
                label={label}
                hint={example(value)}
                checked={units === value}
                onChange={() => settings.set({ units: value })}
              />
            ))}
          </Group>
          <Group title="Thème">
            {THEMES.map(({ value, label }) => (
              <Option
                key={value}
                name="theme"
                label={label}
                checked={theme === value}
                onChange={() => settings.set({ theme: value })}
              />
            ))}
          </Group>
          <p className="text-muted">Ces choix restent sur cet appareil.</p>
        </div>
      </main>
    </>
  )
}

function example(units: UnitSystem): string {
  return [
    formatQuantity({ value: 250, unit: 'GRAM' }, units),
    formatQuantity({ value: 300, unit: 'MILLILITER' }, units),
    formatTemperature(180, units),
  ].join(', ')
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2.5">
      <legend className="mb-3 font-extrabold font-title text-[1.625rem] leading-tight">{title}</legend>
      {children}
    </fieldset>
  )
}

type OptionProps = { name: string; label: string; hint?: string; checked: boolean; onChange: () => void }

function Option({ name, label, hint, checked, onChange }: OptionProps) {
  return (
    <label className="flex min-h-14 items-center gap-4 rounded-[1.125rem] border-2 border-line bg-surface px-4 py-2 has-checked:border-accent">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="size-6 shrink-0 accent-accent"
      />
      <span className="flex min-w-0 flex-col">
        <span className="font-bold text-lg">{label}</span>
        {hint && <span className="text-[0.9375rem] text-muted">{hint}</span>}
      </span>
    </label>
  )
}

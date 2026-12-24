import { useSyncExternalStore } from 'react'

/** Valeur partagée entre les écrans. */
export function createValue<T>(initial: T) {
  const listeners = new Set<() => void>()
  let value = initial

  const get = () => value

  function set(next: T) {
    value = next
    for (const listener of listeners) listener()
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return { get, set, subscribe, use: () => useSyncExternalStore(subscribe, get) }
}

/** Valeur gardée sur l'appareil (`localStorage`), partagée aussi entre les onglets. */
export function createStore<T extends object>(key: string, initial: T) {
  const value = createValue(read())
  let saved = true

  function read(): T {
    try {
      return { ...initial, ...JSON.parse(localStorage.getItem(key) ?? '{}') }
    } catch {
      return initial
    }
  }

  /** Part de la valeur enregistrée : un autre onglet a pu la changer pendant que cette page dormait. */
  function update(change: (current: T) => T) {
    const next = change(saved ? read() : value.get())
    try {
      localStorage.setItem(key, JSON.stringify(next))
      saved = true
    } catch {
      // Stockage plein ou interdit : la valeur reste valable jusqu'à la fermeture.
      saved = false
    }
    value.set(next)
  }

  function set(changes: Partial<T>) {
    update((current) => ({ ...current, ...changes }))
  }

  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) value.set(read())
  })

  return { ...value, set, update }
}

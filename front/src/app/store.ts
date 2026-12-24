import { useSyncExternalStore } from 'react'

/** Valeur gardée sur l'appareil (`localStorage`), partagée entre les écrans et les onglets. */
export function createStore<T extends object>(key: string, initial: T) {
  const listeners = new Set<() => void>()
  let value = read()
  let saved = true

  function read(): T {
    try {
      return { ...initial, ...JSON.parse(localStorage.getItem(key) ?? '{}') }
    } catch {
      return initial
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  function get() {
    return value
  }

  /** Part de la valeur enregistrée : un autre onglet a pu la changer pendant que cette page dormait. */
  function update(change: (current: T) => T) {
    value = change(saved ? read() : value)
    try {
      localStorage.setItem(key, JSON.stringify(value))
      saved = true
    } catch {
      // Stockage plein ou interdit : la valeur reste valable jusqu'à la fermeture.
      saved = false
    }
    for (const listener of listeners) listener()
  }

  function set(changes: Partial<T>) {
    update((current) => ({ ...current, ...changes }))
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return
    value = read()
    for (const listener of listeners) listener()
  })

  return { get, set, update, subscribe, use: () => useSyncExternalStore(subscribe, get) }
}

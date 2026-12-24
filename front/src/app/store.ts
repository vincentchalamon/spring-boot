import { useSyncExternalStore } from 'react'

/** Valeur gardée sur l'appareil (`localStorage`), partagée entre les écrans et les onglets. */
export function createStore<T extends object>(key: string, initial: T) {
  const listeners = new Set<() => void>()
  let value = read()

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

  function set(changes: Partial<T>) {
    value = { ...value, ...changes }
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Stockage plein ou interdit : la valeur reste valable jusqu'à la fermeture.
    }
    for (const listener of listeners) listener()
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return
    value = read()
    for (const listener of listeners) listener()
  })

  return { get, set, subscribe, use: () => useSyncExternalStore(subscribe, get) }
}

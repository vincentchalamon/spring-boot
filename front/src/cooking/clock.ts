import { useSyncExternalStore } from 'react'

let now = Date.now()
let worker: Worker | undefined
const listeners = new Set<() => void>()

/** L'heure, rafraîchie quatre fois par seconde tant que quelqu'un l'écoute. */
export const clock = {
  get: () => now,

  subscribe(listener: () => void) {
    listeners.add(listener)
    now = Date.now()
    if (!worker) {
      worker = new Worker(new URL('./clock.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = () => {
        now = Date.now()
        for (const notify of listeners) notify()
      }
    }
    return () => {
      listeners.delete(listener)
      if (listeners.size > 0) return
      worker?.terminate()
      worker = undefined
    }
  },
}

const never = () => () => {}

/** `running` à faux : aucun rafraîchissement, donc aucun coût quand aucun minuteur ne tourne. */
export function useNow(running: boolean): number {
  return useSyncExternalStore(running ? clock.subscribe : never, clock.get)
}

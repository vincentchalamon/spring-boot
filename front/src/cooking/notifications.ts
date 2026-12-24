import { type PermissionState, type PluginListenerHandle, registerPlugin } from '@capacitor/core'
import { useSyncExternalStore } from 'react'
import { isNative } from '../app/native'
import type { Timer } from './cooking'
import { cooking } from './state'

type Step = { recipeId: string; step: number }
type Permission = { notifications: PermissionState }

/** Code natif : android/app/src/main/java/.../TimersPlugin.java */
const Timers = registerPlugin<{
  schedule(alarm: { id: number; at: number; title: string; text: string } & Step): Promise<void>
  cancel(alarm: { id: number }): Promise<void>
  checkPermissions(): Promise<Permission>
  requestPermissions(): Promise<Permission>
  addListener(event: 'open', listener: (step: Step) => void): Promise<PluginListenerHandle>
}>('Timers')

let permission: 'unknown' | 'granted' | 'denied' = 'unknown'
const listeners = new Set<() => void>()

/** Vrai si Android sonne à la place de la page. */
export const notifiesTimers = () => permission === 'granted'

export function useNotificationsDenied(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => permission === 'denied',
  )
}

/** Programme une notification par minuteur. Elle suit ses changements : pause, +1 min, arrêt. */
export async function setUpNotifications(openStep: (recipeId: string, step: number) => void) {
  if (!isNative) return

  let previous = cooking.get().timers
  let queue = Promise.resolve()

  cooking.subscribe(() => {
    const { timers } = cooking.get()
    const obsolete = previous.filter((timer) => !timers.some((other) => isSame(timer, other)))
    const started = timers.filter(
      (timer) => timer.pausedAt === undefined && !previous.some((other) => isSame(timer, other)),
    )
    previous = timers
    queue = queue.then(async () => {
      for (const { id } of obsolete) await Timers.cancel({ id })
      if (started.length > 0) await schedule(started)
    })
  })

  Timers.addListener('open', ({ recipeId, step }) => openStep(recipeId, step))

  const { notifications } = await Timers.checkPermissions()
  if (notifications !== 'prompt') setPermission(notifications === 'granted' ? 'granted' : 'denied')
}

function isSame(a: Timer, b: Timer): boolean {
  return a.id === b.id && a.endsAt === b.endsAt && a.pausedAt === b.pausedAt
}

function setPermission(value: typeof permission) {
  permission = value
  for (const listener of listeners) listener()
}

/** L'autorisation est demandée au premier minuteur, pas à l'ouverture. */
async function schedule(timers: Timer[]) {
  const { notifications } = await Timers.requestPermissions()
  setPermission(notifications === 'granted' ? 'granted' : 'denied')
  if (notifications !== 'granted') return
  for (const { id, recipeId, recipeTitle, step, text, endsAt } of timers) {
    await Timers.schedule({
      id,
      at: endsAt,
      title: `Étape ${step + 1} terminée`,
      text: `${recipeTitle} : ${text}`,
      recipeId,
      step,
    })
  }
}

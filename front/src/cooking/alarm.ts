import alarmUrl from '../../android/app/src/main/res/raw/alarm.mp3'
import { clock } from './clock'
import { secondsLeft } from './cooking'
import { permission } from './notifications'
import { cooking } from './state'

const RINGS_FOR = 30_000

/**
 * Sonnerie de la page, dans un navigateur. Dans l'APK, elle vient de la notification Android :
 * la page ne sonne que si les notifications sont refusées.
 */
export function setUpAlarm() {
  const audio = new Audio()
  audio.loop = true
  audio.preload = 'auto'
  let stopClock: (() => void) | undefined

  function update() {
    const now = Date.now()
    const { timers } = cooking.get()
    const active = timers.filter(({ pausedAt, endsAt }) => pausedAt === undefined && endsAt + RINGS_FOR > now)

    if (active.length > 0) {
      stopClock ??= clock.subscribe(update)
      // Chargé dès maintenant : un navigateur ne charge pas de son dans un onglet masqué.
      if (!audio.src) audio.src = alarmUrl
    } else {
      stopClock?.()
      stopClock = undefined
    }

    const ringing = permission.get() !== 'granted' && active.some((timer) => secondsLeft(timer, now) === 0)
    if (ringing && audio.paused) {
      // Refusé si la page vient d'être rechargée : nouvel essai à chaque tic, jusqu'au premier geste.
      audio.play().catch(() => {})
    } else if (!ringing && !audio.paused) {
      audio.pause()
      audio.currentTime = 0
    }
  }

  cooking.subscribe(update)
  update()
}

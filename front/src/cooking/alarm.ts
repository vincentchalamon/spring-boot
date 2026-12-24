import alarmUrl from '../../android/app/src/main/res/raw/alarm.mp3'
import { clock } from './clock'
import { secondsLeft } from './cooking'
import { notifiesTimers } from './notifications'
import { cooking } from './state'

const RINGS_FOR = 30_000

/**
 * Sonnerie de la page, dans un navigateur. Dans l'APK, elle vient de la notification Android :
 * la page ne sonne que si les notifications sont refusées.
 */
export function setUpAlarm() {
  let audio: HTMLAudioElement | undefined
  let stopClock: (() => void) | undefined

  function update() {
    const now = Date.now()
    const { timers } = cooking.get()
    const active = timers.filter(({ pausedAt, endsAt }) => pausedAt === undefined && endsAt + RINGS_FOR > now)

    if (active.length > 0) stopClock ??= clock.subscribe(update)
    else {
      stopClock?.()
      stopClock = undefined
    }

    const ringing = !notifiesTimers() && active.some((timer) => secondsLeft(timer, now) === 0)
    if (ringing && !audio) {
      audio = new Audio(alarmUrl)
      audio.loop = true
      // Refusé si la page vient d'être rechargée sans aucun geste : le bandeau reste visible.
      audio.play().catch(() => {})
    } else if (!ringing && audio) {
      audio.pause()
      audio = undefined
    }
  }

  cooking.subscribe(update)
  update()
}

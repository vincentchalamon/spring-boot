import { secondsLeft } from '../cooking/cooking'
import { formatClock } from '../cooking/formatClock'
import { useTimers } from '../cooking/state'

/** Titre de l'onglet, précédé du minuteur le plus proche de la fin : il se lit depuis un autre onglet. */
export function PageTitle({ children }: { children: string }) {
  const { timers, now } = useTimers()
  const [first] = timers
    .filter(({ pausedAt }) => pausedAt === undefined)
    .map((timer) => ({ step: timer.step + 1, left: secondsLeft(timer, now) }))
    .sort((a, b) => a.left - b.left)
  const prefix = first && `${first.left > 0 ? formatClock(first.left) : `Étape ${first.step} terminée`} - `

  return <title>{`${prefix ?? ''}${children} - Obi-Wan Quinoa`}</title>
}

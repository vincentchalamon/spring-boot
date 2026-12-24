/** Durée ISO-8601 de `java.time.Duration` ("PT1H15M") en secondes. */
export function parseDuration(iso: string): number {
  const [, hours = 0, minutes = 0, seconds = 0] =
    /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)(?:\.\d+)?S)?$/.exec(iso) ?? []
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)
}

/** "45 s", "2 min", "1 min 30", "3 h", "1 h 15". */
export function formatDuration(total: number): string {
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const parts = hours > 0 ? [hours, 'h', minutes] : minutes > 0 ? [minutes, 'min', seconds] : [seconds, 's']
  return parts.filter((part) => part !== 0).join('\u00a0')
}

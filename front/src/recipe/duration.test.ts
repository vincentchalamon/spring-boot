import { expect, test } from 'vitest'
import { formatDuration, parseDuration } from './duration'

test.each([
  ['PT45S', 45, '45 s'],
  ['PT2M', 120, '2 min'],
  ['PT1M30S', 90, '1 min 30'],
  ['PT1H', 3600, '1 h'],
  ['PT1H15M', 4500, '1 h 15'],
  ['PT26H', 93_600, '26 h'],
])('%s : %d secondes, %s', (iso, seconds, text) => {
  expect(parseDuration(iso)).toBe(seconds)
  expect(formatDuration(seconds).replaceAll('\u00a0', ' ')).toBe(text)
})

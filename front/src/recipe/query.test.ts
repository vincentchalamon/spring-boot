import { expect, test } from 'vitest'
import { parseQuery, toggle, toSearchParams } from './query'

const roundTrip = (search: string) => toSearchParams(parseQuery(new URLSearchParams(search))).toString()

test("les filtres font l'aller-retour avec l'adresse", () => {
  const search = 'q=riz&recommended=true&type=DESSERT&type=SNACK&diet=VEGAN&minCalories=100&maxCalories=300'
  expect(roundTrip(search)).toBe(search)
  expect(roundTrip('')).toBe('')
})

test('les valeurs inconnues ou vides sont ignorées', () => {
  expect(roundTrip('q=+&type=PIZZA&diet=&minCalories=abc&maxCalories=-5&recommended=1')).toBe('')
})

test('toggle ajoute ou retire', () => {
  expect(toggle(['a'], 'b')).toEqual(['a', 'b'])
  expect(toggle(['a', 'b'], 'a')).toEqual(['b'])
})

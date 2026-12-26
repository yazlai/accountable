import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  currentMinute,
  formatDate,
  formatDay,
  formatEuros,
  formatLongMonth,
  formatMonth,
  formatPercent,
  formatTime,
  formatTotal,
  formatValueInput,
  plural,
  today,
} from './format'

/** Compare sans tenir compte du type d'espace. */
const spaces = (text: string) => text.replace(/\s/g, ' ')

test.each([
  [123456, '1 234,56 €'],
  [0, '0,00 €'],
  [5, '0,05 €'],
  [99_999_999_999, '999 999 999,99 €'],
])('%i centimes', (cents, expected) => {
  expect(spaces(formatEuros(cents))).toBe(expected)
  expect(spaces(formatValueInput(cents))).toBe(expected.replace(' €', ''))
})

test('totaux sans centimes', () => {
  expect(spaces(formatTotal(15_410_000))).toBe('154 100 €')
  expect(spaces(formatTotal(123_456))).toBe('1 235 €')
})

test('uniquement des espaces insécables présentes dans JetBrains Mono', () => {
  expect(formatEuros(123456)).toBe('1\u00a0234,56\u00a0€')
  expect(formatPercent(40)).toBe('40\u00a0%')
})

test('dates et heures', () => {
  expect(formatDate('2026-12-22')).toBe('22/12/2026')
  expect(formatDate('2026-12-22T14:30:00')).toBe('22/12/2026')
  expect(formatTime('2026-12-22T14:30:00')).toBe('14:30')
  expect(formatMonth('2026-12')).toBe('déc.')
  expect(formatLongMonth('2027-01')).toBe('janvier 2027')
})

describe.each(['Pacific/Honolulu', 'Europe/Paris', 'Pacific/Auckland'])('appareil réglé sur %s', (zone) => {
  beforeEach(() => void vi.stubEnv('TZ', zone))
  afterEach(() => void vi.unstubAllEnvs())

  test('l’appareil est bien dans ce fuseau', () => {
    expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone)
  })

  test.each([
    ["l'hiver, après minuit à Paris", '2026-01-04T23:05:00Z', '2026-01-05T00:05', '5 janvier'],
    ["l'hiver, avant minuit à Paris", '2026-01-05T22:59:58Z', '2026-01-05T23:59', '5 janvier'],
    ["l'été, après minuit à Paris", '2026-06-30T22:05:00Z', '2026-07-01T00:05', '1er juillet'],
    ["l'été, avant minuit à Paris", '2026-07-01T21:59:58Z', '2026-07-01T23:59', '1er juillet'],
  ])('%s', (_, instant, minute, day) => {
    const now = new Date(instant)
    expect(currentMinute(now)).toBe(minute)
    expect(today(now)).toBe(minute.slice(0, 10))
    expect(formatDay(now)).toBe(day)
  })

  test('une date enregistrée et un mois s’affichent sans décalage', () => {
    expect(formatDate('2026-12-31T23:30:00')).toBe('31/12/2026')
    expect(formatTime('2026-12-31T23:30:00')).toBe('23:30')
    expect(formatMonth('2026-12')).toBe('déc.')
    expect(formatLongMonth('2027-01')).toBe('janvier 2027')
  })
})

test('pluriel', () => {
  expect([0, 1, 2].map((n) => plural(n, 'résultat'))).toEqual(['0 résultat', '1 résultat', '2 résultats'])
})

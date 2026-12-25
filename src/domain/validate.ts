import { daysBetween } from './dates'
import type { Measurement, Session } from './types'

type Errors = Record<string, string>

function range(e: Errors, o: object, key: string, min: number, max: number) {
  const v = (o as Record<string, unknown>)[key]
  if (typeof v === 'number' && (v < min || v > max)) e[key] = `Må være mellom ${min} og ${max}`
}

export function validateSession(s: Partial<Session>): Errors {
  const e: Errors = {}
  if (!s.date) e.date = 'Velg dato'
  if (!s.type) e.type = 'Velg type'
  if (s.minutes === undefined) e.minutes = 'Fyll inn antall minutter'
  range(e, s, 'minutes', 1, 600)
  range(e, s, 'avgPulse', 30, 230)
  range(e, s, 'maxPulse', 30, 230)
  range(e, s, 'kcal', 0, 10000)
  range(e, s, 'km', 0, 500)
  range(e, s, 'avgWatts', 0, 1000)
  if (!e.maxPulse && s.avgPulse !== undefined && s.maxPulse !== undefined && s.maxPulse < s.avgPulse)
    e.maxPulse = 'Kan ikke være lavere enn snittpulsen'
  return e
}

export const MEASURE_KEYS = [
  'weightKg', 'bodyFatPct', 'restingPulse', 'ftpWatts', 'waistCm', 'reachCm', 'maxPushUps', 'plankSeconds',
] as const

export function validateMeasurement(m: Partial<Measurement>): Errors {
  const e: Errors = {}
  if (!m.date) e.date = 'Velg dato'
  if (MEASURE_KEYS.every(k => m[k] === undefined)) e.weightKg = 'Fyll inn minst én verdi'
  range(e, m, 'weightKg', 30, 300)
  range(e, m, 'bodyFatPct', 2, 70)
  range(e, m, 'restingPulse', 30, 230)
  range(e, m, 'ftpWatts', 40, 600)
  range(e, m, 'waistCm', 40, 200)
  range(e, m, 'reachCm', -60, 40)
  range(e, m, 'maxPushUps', 0, 300)
  range(e, m, 'plankSeconds', 0, 3600)
  if (m.maxPushUps !== undefined && !m.pushUpKind) e.maxPushUps = 'Velg på tær eller på knær'
  return e
}

export function ftpFrom20MinTest(avgWatts: number): number {
  return Math.round(avgWatts * 0.95)
}

export type DueKey = 'waist' | 'reach' | 'maxTest'
export function dueMeasurements(ms: Measurement[], skipped: Partial<Record<DueKey, string>>, today: string): DueKey[] {
  const newest = (has: (m: Measurement) => boolean) => ms.filter(has).map(m => m.date).sort().at(-1)
  const rules: [DueKey, number, (m: Measurement) => boolean][] = [
    ['waist', 14, m => m.waistCm !== undefined],
    ['reach', 30, m => m.reachCm !== undefined],
    ['maxTest', 30, m => m.maxPushUps !== undefined || m.plankSeconds !== undefined],
  ]
  return rules
    .filter(([key, days, has]) => {
      const since = [newest(has), skipped[key]].filter(d => d !== undefined).sort().at(-1)
      return !since || daysBetween(since, today) >= days
    })
    .map(([key]) => key)
}

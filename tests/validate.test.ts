import { expect, test } from 'vitest'
import { dueMeasurements, ftpFrom20MinTest, validateMeasurement, validateSession } from '../src/domain/validate'

const s = { date: '2026-12-25', type: 'home' as const, minutes: 30 }
const d = '2026-12-25'

test('ftp is 95 % of a 20 minute test', () => expect(ftpFrom20MinTest(200)).toBe(190))
test('a session needs date, type and minutes only', () => {
  expect(validateSession(s)).toEqual({})
  expect(validateSession({ ...s, minutes: undefined })).toHaveProperty('minutes')
  expect(validateSession({ ...s, minutes: 601 })).toHaveProperty('minutes')
})
test('impossible pulse is refused', () => {
  expect(validateSession({ ...s, avgPulse: 140, maxPulse: 120 })).toHaveProperty('maxPulse')
  expect(validateSession({ ...s, avgPulse: 300 })).toHaveProperty('avgPulse')
})
test('a measurement needs at least one value', () => {
  expect(Object.keys(validateMeasurement({ date: d }))).toHaveLength(1)
  expect(validateMeasurement({ date: d, weightKg: 82.4 })).toEqual({})
  expect(validateMeasurement({ date: d, reachCm: -5 })).toEqual({})
  expect(validateMeasurement({ date: d, weightKg: 824 })).toHaveProperty('weightKg')
})
test('push-ups need to say which kind', () => {
  expect(validateMeasurement({ date: d, maxPushUps: 12 })).toHaveProperty('maxPushUps')
  expect(validateMeasurement({ date: d, maxPushUps: 12, pushUpKind: 'knee' })).toEqual({})
})
test('reminders: waist after 14 days, tests after 30, skip counts', () => {
  const m = (date: string) => [{ id: 'a', date, waistCm: 90, reachCm: 2, maxPushUps: 10, pushUpKind: 'full' as const, plankSeconds: 60 }]
  expect(dueMeasurements(m('2026-12-12'), {}, d)).toEqual([])
  expect(dueMeasurements(m('2026-12-11'), {}, d)).toEqual(['waist'])
  expect(dueMeasurements(m('2026-11-25'), {}, d)).toEqual(['waist', 'reach', 'maxTest'])
  expect(dueMeasurements([], {}, d)).toEqual(['waist', 'reach', 'maxTest'])
  expect(dueMeasurements([], { waist: d }, d)).toEqual(['reach', 'maxTest'])
})

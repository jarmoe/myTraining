import { expect, test } from 'vitest'
import { EXERCISES } from '../src/domain/exercises'

test('ids are unique', () => {
  expect(new Set(EXERCISES.map(e => e.id)).size).toBe(EXERCISES.length)
})
test('there is enough to choose from', () => {
  for (const eq of ['none', 'kettlebell', 'dumbbells'])
    expect(EXERCISES.filter(e => e.equipment === eq).length).toBeGreaterThanOrEqual(6)
  expect(EXERCISES.filter(e => e.group === 'flexibility').length).toBeGreaterThanOrEqual(6)
})
test('every exercise is explained and has sensible defaults', () => {
  for (const e of EXERCISES) {
    expect(e.steps.length, e.id).toBeGreaterThanOrEqual(2)
    expect(e.steps.length, e.id).toBeLessThanOrEqual(4)
    expect(e.avoid, e.id).not.toBe('')
    expect(Boolean(e.defaults.reps) !== Boolean(e.defaults.seconds), e.id).toBe(true)
    if (e.equipment === 'kettlebell') expect(e.defaults.kg).toBe(16)
    else if (e.equipment === 'dumbbells') {
      expect(e.defaults.kg).toBeGreaterThanOrEqual(1)
      expect(e.defaults.kg).toBeLessThanOrEqual(6)
      expect(e.weights, e.id).toBeDefined()
    } else expect(e.defaults.kg).toBeUndefined()
  }
})

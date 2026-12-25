import { expect, test } from 'vitest'
import { exerciseById } from '../src/domain/exercises'
import { copyRoutine, estimateMinutes, planFor, READY_MADE } from '../src/domain/routines'
import { emptyPlan } from '../src/domain/types'

test('ready-made routines only use exercises that exist', () => {
  expect(READY_MADE.map(r => r.name)).toEqual(['Morgenstyrke', 'Kettlebell helkropp', 'Kveldsmyk'])
  for (const r of READY_MADE) for (const i of r.items) expect(exerciseById.has(i.exerciseId), i.exerciseId).toBe(true)
})
test('time is estimated from reps, holds and rests between sets', () => {
  const item = { exerciseId: 'squat', sets: 3, reps: 10, restSeconds: 60 }
  expect(estimateMinutes({ id: 'a', name: 'a', items: [item] })).toBe(4)
  expect(estimateMinutes({ id: 'a', name: 'a', items: [] })).toBe(0)
})
test('reps on each side count twice', () => {
  const item = { exerciseId: 'kb-row', sets: 1, reps: 20, restSeconds: 60 }
  expect(estimateMinutes({ id: 'a', name: 'a', items: [item] })).toBe(2)
})
test('the plan is looked up by weekday', () => {
  const plan = emptyPlan()
  plan[0] = [{ kind: 'ride', type: 'spinning' }]
  expect(planFor(plan, '2026-12-21')).toEqual([{ kind: 'ride', type: 'spinning' }])
  expect(planFor(plan, '2026-12-22')).toEqual([])
})
test('a copy can be changed without touching the original', () => {
  const c = copyRoutine(READY_MADE[0], 'new')
  c.items[0].sets = 99
  expect(c.id).toBe('new')
  expect(READY_MADE[0].items[0].sets).not.toBe(99)
})

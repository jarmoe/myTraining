import { expect, test } from 'vitest'
import type { Routine, Session } from '../src/domain/types'
import { finishSet, goTo, lastTime, remaining, skipRest, startWorkout, undoSet } from '../src/domain/workout'

const T = 1_000_000
const routine: Routine = {
  id: 'r', name: 'Test',
  items: [
    { exerciseId: 'kb-swing', sets: 2, reps: 15, kg: 16, restSeconds: 60 },
    { exerciseId: 'db-curl', sets: 1, reps: 12, kg: 6, restSeconds: 30 },
  ],
}

test('finishing a set starts the rest', () => {
  const w = finishSet(startWorkout(routine, T), { reps: 15, kg: 16 }, T)
  expect(w.phase).toBe('rest')
  expect(w.phaseEndsAt).toBe(T + 60_000)
  expect([w.itemIndex, w.setIndex]).toEqual([0, 1])
})
test('the timer follows the clock, also when the phone has been asleep', () => {
  const w = finishSet(startWorkout(routine, T), { reps: 15 }, T)
  expect(remaining(w, T + 45_000)).toBe(15)
  expect(remaining(w, T + 90_000)).toBe(0)
})
test('results hold what was actually done', () => {
  let w = finishSet(startWorkout(routine, T), { reps: 11, kg: 16 }, T)
  w = finishSet(skipRest(w), { reps: 9, kg: 16 }, T)
  w = finishSet(skipRest(w), { reps: 10, kg: 4.5 }, T)
  expect(w.results).toEqual([
    { exerciseId: 'kb-swing', exerciseName: 'Kettlebellsving', reps: 11, kg: 16, weights: 1 },
    { exerciseId: 'kb-swing', exerciseName: 'Kettlebellsving', reps: 9, kg: 16, weights: 1 },
    { exerciseId: 'db-curl', exerciseName: 'Bicepscurl med håndvekter', reps: 10, kg: 4.5, weights: 2 },
  ])
})
test('the last set ends the workout without a rest', () => {
  let w = finishSet(startWorkout(routine, T), { reps: 15 }, T)
  w = finishSet(skipRest(w), { reps: 15 }, T)
  w = finishSet(skipRest(w), { reps: 12 }, T)
  expect(w.phase).toBe('done')
  expect(w.phaseEndsAt).toBeUndefined()
})
test('a wrong tap can be undone and an exercise skipped', () => {
  let w = finishSet(startWorkout(routine, T), { reps: 15 }, T)
  w = undoSet(w)
  expect([w.phase, w.itemIndex, w.setIndex, w.results.length]).toEqual(['work', 0, 0, 0])
  w = goTo(w, 1)
  expect([w.itemIndex, w.setIndex]).toEqual([1, 0])
  expect(goTo(w, 2).phase).toBe('done')
})
test('undo after a skip goes back to where that set was done', () => {
  let w = finishSet(startWorkout(routine, T), { reps: 15 }, T)
  w = undoSet(goTo(w, 1))
  expect([w.itemIndex, w.setIndex, w.results.length]).toEqual([0, 0, 0])
})
test('last time is the newest session with the exercise', () => {
  const s = (id: string, date: string, time: string, reps: number): Session => ({
    id, date, time, type: 'home', name: 'x', minutes: 1, sets: [{ exerciseId: 'squat', exerciseName: 'Knebøy', reps }],
  })
  const list = [s('b', '2026-12-20', '07:00', 12), s('c', '2026-12-20', '19:00', 14), s('a', '2026-12-01', '07:00', 10)]
  expect(lastTime(list, 'squat').map(r => r.reps)).toEqual([14])
  expect(lastTime(list, 'plank')).toEqual([])
})

import { expect, test } from 'vitest'
import { bestSets, exerciseProgress, minutesPerWeek, pulsePerType, pushUpSeries, series, sessionVolumeKg, wattsPerKg } from '../src/domain/stats'
import type { Measurement, Session, SetResult } from '../src/domain/types'

const T = '2026-12-25'
const ms = (...l: Omit<Measurement, 'id'>[]): Measurement[] => l.map((m, i) => ({ id: String(i), ...m }))
const ses = (date: string, minutes: number, sets: SetResult[] = [], over: Partial<Session> = {}): Session =>
  ({ id: date + minutes, date, time: '07:00', type: 'home', name: 'x', minutes, sets, ...over })
const set = (reps: number, kg?: number, weights?: 1 | 2, exerciseId = 'x'): SetResult => ({ exerciseId, exerciseName: exerciseId, reps, kg, weights })

test('series is sorted, skips gaps and respects the range', () => {
  const l = ms({ date: '2026-12-20', weightKg: 82 }, { date: '2026-12-22', restingPulse: 55 }, { date: '2026-12-01', weightKg: 83 }, { date: '2026-01-01', weightKg: 90 })
  expect(series(l, 'weightKg', '4w', T).map(p => p.value)).toEqual([83, 82])
  expect(series(l, 'weightKg', 'all', T).map(p => p.value)).toEqual([90, 83, 82])
})
test('watts per kg uses the latest weight known on that date', () => {
  const l = ms({ date: '2026-12-01', weightKg: 80 }, { date: '2026-12-10', ftpWatts: 200 }, { date: '2026-12-20', weightKg: 70 }, { date: '2026-11-01', ftpWatts: 190 })
  expect(wattsPerKg(l)).toEqual([{ date: '2026-12-10', value: 2.5 }])
})
test('weeks without training are shown as zero', () => {
  const w = minutesPerWeek([ses('2026-12-08', 30), ses('2026-12-23', 45, [], { type: 'spinning' })], 'all', T)
  expect(w.map(x => x.week)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21'])
  expect(w[0].minutes.home).toBe(30)
  expect(Object.values(w[1].minutes)).toEqual([0, 0, 0, 0])
  expect(w[2].minutes.spinning).toBe(45)
})
test('best set prefers weight, then reps', () => {
  const b = bestSets([ses('2026-12-01', 1, [set(12, 5), set(8, 6)]), ses('2026-12-08', 1, [set(10, 6)])])
  expect(b).toHaveLength(1)
  expect(b[0]).toMatchObject({ kg: 6, reps: 10, date: '2026-12-08' })
})
test('progress counts both hand weights', () => {
  const s = ses('2026-12-20', 1, [set(10, 5, 2), set(10, 5, 2)])
  expect(exerciseProgress([s], 'x', 'all', T)).toEqual([{ date: '2026-12-20', sessionId: s.id, totalReps: 20, topKg: 5, volumeKg: 200, seconds: 0 }])
  const k = [set(12, 16, 1, 'k'), set(12, 16, 1, 'k'), set(12, 16, 1, 'k')]
  expect(exerciseProgress([ses('2026-12-20', 1, k)], 'k', 'all', T)[0].volumeKg).toBe(576)
  expect(sessionVolumeKg(ses('2026-12-20', 1, [...s.sets, ...k]))).toBe(776)
})
test('body weight sets have no kilos', () => {
  const p = exerciseProgress([ses('2026-12-20', 1, [set(10)])], 'x', 'all', T)[0]
  expect(p.volumeKg).toBe(0)
  expect(p.topKg).toBeUndefined()
})
test('push-ups on knees and toes are kept apart', () => {
  const l = ms({ date: '2026-12-01', maxPushUps: 20, pushUpKind: 'knee' }, { date: '2026-12-20', maxPushUps: 8, pushUpKind: 'full' })
  expect(pushUpSeries(l, 'full', 'all', T)).toEqual([{ date: '2026-12-20', value: 8 }])
  expect(pushUpSeries(l, 'knee', 'all', T)).toEqual([{ date: '2026-12-01', value: 20 }])
})
test('session pulse is split by type', () => {
  const l = [ses('2026-12-20', 1, [], { avgPulse: 120 }), ses('2026-12-21', 1, [], { avgPulse: 145, type: 'spinning' }), ses('2026-12-22', 1)]
  expect(pulsePerType(l, 'home', 'all', T)).toEqual([{ date: '2026-12-20', value: 120 }])
})
test('reps on each side lift the weight twice', () => {
  expect(sessionVolumeKg(ses('2026-12-20', 1, [{ ...set(10, 16), sides: 2 }]))).toBe(320)
})

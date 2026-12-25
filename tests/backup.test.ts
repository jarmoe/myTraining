import { beforeEach, expect, test, vi } from 'vitest'
import { createBackup, parseBackup, restore } from '../src/domain/backup'
import { db, setSetting } from '../src/db'
import { emptyPlan } from '../src/domain/types'

beforeEach(async () => {
  await Promise.all([db.routines.clear(), db.sessions.clear(), db.measurements.clear(), db.settings.clear()])
  await db.measurements.put({ id: 'm', date: '2026-12-25', weightKg: 82.4 })
  await db.routines.put({ id: 'r', name: 'Min', items: [{ exerciseId: 'squat', sets: 3, reps: 10, restSeconds: 30 }] })
  await db.sessions.put({ id: 's', date: '2026-12-25', time: '07:00', type: 'home', name: 'Min', minutes: 20, sets: [] })
  await setSetting('plan', { ...emptyPlan(), 0: [{ kind: 'routine', routineId: 'r' }] })
})

test('a backup restores everything', async () => {
  const text = JSON.stringify(await createBackup())
  await Promise.all([db.routines.clear(), db.sessions.clear(), db.measurements.clear(), db.settings.clear()])
  await restore(parseBackup(text))
  expect(await db.measurements.toArray()).toEqual([{ id: 'm', date: '2026-12-25', weightKg: 82.4 }])
  expect((await createBackup()).plan[0]).toEqual([{ kind: 'routine', routineId: 'r' }])
  expect(await db.routines.count()).toBe(1)
  expect(await db.sessions.count()).toBe(1)
})
test('other files are refused', () => {
  expect(() => parseBackup('{}')).toThrow()
  expect(() => parseBackup('not json')).toThrow()
  expect(() => parseBackup('null')).toThrow()
  expect(() => parseBackup(JSON.stringify({ app: 'training-app', version: 1, savedAt: 'x', routines: [], sessions: [{ foo: 1 }], measurements: [], plan: emptyPlan() }))).toThrow()
})
test('a restore that fails leaves the old data', async () => {
  const b = await createBackup()
  b.measurements = [{ id: 'other', date: '2026-01-01', weightKg: 70 }]
  const spy = vi.spyOn(db.measurements, 'bulkPut').mockRejectedValueOnce(new Error('full'))
  await expect(restore(b)).rejects.toThrow()
  spy.mockRestore()
  expect((await db.measurements.toArray())[0].id).toBe('m')
  expect(await db.routines.count()).toBe(1)
})

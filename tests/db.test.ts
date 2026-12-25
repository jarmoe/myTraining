import { expect, test } from 'vitest'
import { db } from '../src/db'
import type { Session } from '../src/domain/types'

test('a session reads back unchanged', async () => {
  const s: Session = {
    id: 'a', date: '2026-12-25', time: '07:30', type: 'home', name: 'Morgenstyrke', minutes: 25, avgPulse: 118,
    sets: [{ exerciseId: 'kb-swing', exerciseName: 'Kettlebellsving', reps: 15, kg: 16, weights: 1 }],
  }
  await db.sessions.put(s)
  expect(await db.sessions.get('a')).toEqual(s)
})

import { db, getSetting } from '../db'
import { emptyPlan, type Measurement, type Routine, type Session, type WeekPlan } from './types'

export interface Backup {
  app: 'training-app'
  version: 1
  savedAt: string
  routines: Routine[]
  sessions: Session[]
  measurements: Measurement[]
  plan: WeekPlan
}

export async function createBackup(): Promise<Backup> {
  const [routines, sessions, measurements, plan] = await Promise.all([
    db.routines.toArray(), db.sessions.toArray(), db.measurements.toArray(), getSetting<WeekPlan>('plan'),
  ])
  return { app: 'training-app', version: 1, savedAt: new Date().toISOString(), routines, sessions, measurements, plan: plan ?? emptyPlan() }
}

const text = (v: unknown) => typeof v === 'string' && v !== ''
const day = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

export function parseBackup(raw: string): Backup {
  let b: Backup
  try { b = JSON.parse(raw) } catch { throw new Error('Filen kan ikke leses. Velg en sikkerhetskopi fra denne appen.') }
  const lists = [b?.routines, b?.sessions, b?.measurements]
  if (b?.app !== 'training-app' || !lists.every(Array.isArray)) throw new Error('Dette er ikke en sikkerhetskopi fra denne appen.')
  if (b.version !== 1) throw new Error('Sikkerhetskopien er laget av en nyere versjon av appen.')
  const ok =
    b.routines.every(r => text(r?.id) && text(r.name) && Array.isArray(r.items) && r.items.every(i => text(i?.exerciseId) && i.sets > 0)) &&
    b.sessions.every(s => text(s?.id) && day(s.date) && text(s.time) && text(s.type) && s.minutes > 0 && Array.isArray(s.sets)) &&
    b.measurements.every(m => text(m?.id) && day(m.date)) &&
    [0, 1, 2, 3, 4, 5, 6].every(d => Array.isArray(b.plan?.[d as 0]))
  if (!ok) throw new Error('Sikkerhetskopien er skadet og kan ikke brukes.')
  return b
}

/** Replaces everything in one transaction, so a failure leaves the old data in place. */
export async function restore(b: Backup): Promise<void> {
  await db.transaction('rw', db.routines, db.sessions, db.measurements, db.settings, async () => {
    await db.routines.clear()
    await db.sessions.clear()
    await db.measurements.clear()
    await db.routines.bulkPut(b.routines)
    await db.sessions.bulkPut(b.sessions)
    await db.measurements.bulkPut(b.measurements)
    await db.settings.put({ key: 'plan', value: b.plan })
    await db.settings.delete('activeWorkout')
  })
}

import Dexie, { type Table } from 'dexie'
import type { Measurement, Routine, Session } from './domain/types'

export interface Setting { key: string; value: unknown }

export const db = new Dexie('my-training') as Dexie & {
  routines: Table<Routine, string>
  sessions: Table<Session, string>
  measurements: Table<Measurement, string>
  settings: Table<Setting, string>
}
db.version(1).stores({
  routines: 'id, name',
  sessions: 'id, date',
  measurements: 'id, date',
  settings: 'key',
})

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await db.settings.get(key))?.value as T | undefined
}
export async function setSetting(key: string, value: unknown): Promise<void> {
  if (value === undefined) await db.settings.delete(key)
  else await db.settings.put({ key, value })
}
export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

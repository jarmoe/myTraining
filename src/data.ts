import { useLiveQuery } from 'dexie-react-hooks'
import type { Table } from 'dexie'
import { db, getSetting, setSetting } from './db'
import { READY_MADE } from './domain/routines'
import { emptyPlan, type Routine, type WeekPlan } from './domain/types'
import type { ActiveWorkout } from './domain/workout'
import { toast } from './ui/kit'

export const useSessions = () => useLiveQuery(() => db.sessions.toArray())
export const useMeasurements = () => useLiveQuery(() => db.measurements.toArray())
export const useRoutines = () => useLiveQuery(() => db.routines.orderBy('name').toArray())
export const usePlan = () => useLiveQuery(async () => (await getSetting<WeekPlan>('plan')) ?? emptyPlan())
/** null means that there is none, undefined that it is not read yet. */
export const useActiveWorkout = () => useLiveQuery(async () => (await getSetting<ActiveWorkout>('activeWorkout')) ?? null)
export const useSetting = <T,>(key: string) => useLiveQuery(async () => (await getSetting<T>(key)) ?? null, [key])

export const findRoutine = (own: Routine[], id: string) => own.find(r => r.id === id) ?? READY_MADE.find(r => r.id === id)

export async function savePlan(change: (p: WeekPlan) => void) {
  await db.transaction('rw', db.settings, async () => {
    const plan = structuredClone((await getSetting<WeekPlan>('plan')) ?? emptyPlan())
    change(plan)
    await setSetting('plan', plan)
  })
}

export async function removeWithUndo<T extends { id: string }>(table: Table<T, string>, item: T, text: string) {
  await table.delete(item.id)
  toast(text, { label: 'Angre', run: () => void table.put(item) })
}

import { exerciseById } from './exercises'
import type { Routine, Session, SetResult } from './types'

export interface ActiveWorkout {
  routine: Routine
  startedAt: number
  itemIndex: number
  setIndex: number
  phase: 'work' | 'rest' | 'done'
  phaseEndsAt?: number
  /** Where each result was done, so that it can be undone. */
  done: { itemIndex: number; setIndex: number }[]
  results: SetResult[]
}

export function startWorkout(routine: Routine, now: number): ActiveWorkout {
  return { routine, startedAt: now, itemIndex: 0, setIndex: 0, phase: 'work', done: [], results: [] }
}

export function finishSet(w: ActiveWorkout, r: Pick<SetResult, 'reps' | 'seconds' | 'kg'>, now: number): ActiveWorkout {
  const item = w.routine.items[w.itemIndex]
  const ex = exerciseById.get(item.exerciseId)
  const result: SetResult = { exerciseId: item.exerciseId, exerciseName: ex?.name ?? item.exerciseId, ...r }
  if (r.kg !== undefined) result.weights = ex?.weights ?? 1
  if (ex?.perSide) result.sides = 2
  const base = {
    ...w,
    results: [...w.results, result],
    done: [...w.done, { itemIndex: w.itemIndex, setIndex: w.setIndex }],
  }
  const lastSet = w.setIndex + 1 >= item.sets
  if (lastSet && w.itemIndex + 1 >= w.routine.items.length) return { ...base, phase: 'done', phaseEndsAt: undefined }
  return {
    ...base,
    itemIndex: lastSet ? w.itemIndex + 1 : w.itemIndex,
    setIndex: lastSet ? 0 : w.setIndex + 1,
    phase: 'rest',
    phaseEndsAt: now + item.restSeconds * 1000,
  }
}

export function skipRest(w: ActiveWorkout): ActiveWorkout {
  return { ...w, phase: 'work', phaseEndsAt: undefined }
}
export function addRest(w: ActiveWorkout, seconds: number, now: number): ActiveWorkout {
  return { ...w, phaseEndsAt: Math.max(w.phaseEndsAt ?? now, now) + seconds * 1000 }
}
export function goTo(w: ActiveWorkout, itemIndex: number): ActiveWorkout {
  if (itemIndex >= w.routine.items.length) return { ...w, phase: 'done', phaseEndsAt: undefined }
  return { ...w, itemIndex, setIndex: 0, phase: 'work', phaseEndsAt: undefined }
}
export function undoSet(w: ActiveWorkout): ActiveWorkout {
  const last = w.done.at(-1)
  if (!last) return w
  return { ...w, ...last, phase: 'work', phaseEndsAt: undefined, done: w.done.slice(0, -1), results: w.results.slice(0, -1) }
}
export function remaining(w: ActiveWorkout, now: number): number {
  return w.phaseEndsAt === undefined ? 0 : Math.max(0, Math.ceil((w.phaseEndsAt - now) / 1000))
}
export function lastTime(sessions: Session[], exerciseId: string): SetResult[] {
  const newest = sessions
    .filter(s => s.sets.some(x => x.exerciseId === exerciseId))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0]
  return newest?.sets.filter(x => x.exerciseId === exerciseId) ?? []
}

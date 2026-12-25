import { exerciseById } from './exercises'
import type { PlanEntry, Routine, RoutineItem, WeekPlan } from './types'
import { weekday } from './dates'

const SECONDS_PER_REP = 3

export function itemFor(exerciseId: string, over: Partial<RoutineItem> = {}): RoutineItem {
  return { exerciseId, ...exerciseById.get(exerciseId)!.defaults, ...over }
}

export const READY_MADE: Routine[] = [
  {
    id: 'ready-morning', name: 'Morgenstyrke',
    items: [
      itemFor('cat-cow', { sets: 1, seconds: 40 }), itemFor('squat', { sets: 2 }), itemFor('knee-push-up', { sets: 3 }),
      itemFor('db-row', { sets: 3 }), itemFor('glute-bridge', { sets: 2 }), itemFor('plank', { sets: 2 }),
    ],
  },
  {
    id: 'ready-kettlebell', name: 'Kettlebell helkropp',
    items: [
      itemFor('kb-deadlift', { sets: 2 }), itemFor('kb-goblet-squat'), itemFor('kb-swing'),
      itemFor('kb-row'), itemFor('db-press'), itemFor('kb-march', { sets: 2 }), itemFor('dead-bug', { sets: 2 }),
    ],
  },
  {
    id: 'ready-evening', name: 'Kveldsmyk',
    items: [
      itemFor('cat-cow'), itemFor('hip-flexor'), itemFor('down-dog'), itemFor('cobra'),
      itemFor('forward-fold'), itemFor('quad-stretch'), itemFor('child-pose'),
    ],
  },
]

export function copyRoutine(r: Routine, id: string): Routine {
  return { ...structuredClone(r), id }
}

export function estimateMinutes(r: Routine): number {
  let s = 0
  for (const i of r.items) {
    const sides = exerciseById.get(i.exerciseId)?.perSide ? 2 : 1
    s += i.sets * (i.seconds ?? (i.reps ?? 0) * SECONDS_PER_REP) * sides + (i.sets - 1) * i.restSeconds
  }
  return Math.ceil(s / 60)
}

export function planFor(plan: WeekPlan, date: string): PlanEntry[] {
  return plan[weekday(date)] ?? []
}

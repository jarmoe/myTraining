export type Equipment = 'none' | 'kettlebell' | 'dumbbells'
export type SessionType = 'home' | 'spinning' | 'commute' | 'other'

export interface RoutineItem {
  exerciseId: string
  sets: number
  reps?: number
  seconds?: number
  kg?: number
  restSeconds: number
}
export interface Routine { id: string; name: string; items: RoutineItem[] }

export interface SetResult {
  exerciseId: string
  exerciseName: string
  reps?: number
  seconds?: number
  /** Weight of one kettlebell or one hand weight. */
  kg?: number
  /** How many hand weights were used at once. */
  weights?: 1 | 2
  /** 2 when the reps were done on each side. */
  sides?: 2
}
export interface Session {
  id: string
  date: string
  time: string
  type: SessionType
  name: string
  minutes: number
  avgPulse?: number
  maxPulse?: number
  kcal?: number
  km?: number
  avgWatts?: number
  effort?: 1 | 2 | 3 | 4 | 5
  note?: string
  sets: SetResult[]
}
export interface Measurement {
  id: string
  date: string
  weightKg?: number
  bodyFatPct?: number
  restingPulse?: number
  ftpWatts?: number
  waistCm?: number
  /** Past the toes is positive, short of the toes negative. */
  reachCm?: number
  maxPushUps?: number
  pushUpKind?: 'full' | 'knee'
  plankSeconds?: number
}
export type PlanEntry =
  | { kind: 'routine'; routineId: string }
  | { kind: 'ride'; type: 'spinning' | 'commute' }
/** 0 is Monday. */
export type WeekPlan = Record<0 | 1 | 2 | 3 | 4 | 5 | 6, PlanEntry[]>
export type Weekday = keyof WeekPlan
export const emptyPlan = (): WeekPlan => ({ 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] })

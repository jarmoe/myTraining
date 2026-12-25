import { addDays, weekStart } from './dates'
import type { Measurement, Session, SessionType, SetResult } from './types'

export type Range = '4w' | '3m' | '1y' | 'all'
export interface DataPoint { date: string; value: number }
export type MeasureKey = 'weightKg' | 'bodyFatPct' | 'restingPulse' | 'ftpWatts' | 'waistCm' | 'reachCm' | 'plankSeconds'

const DAYS: Record<Exclude<Range, 'all'>, number> = { '4w': 28, '3m': 91, '1y': 365 }
export const rangeStart = (range: Range, today: string) => (range === 'all' ? '' : addDays(today, -DAYS[range]))

const byDate = <T extends { date: string }>(a: T, b: T) => a.date.localeCompare(b.date)
const inOrder = (a: Session, b: Session) => (a.date + a.time).localeCompare(b.date + b.time)

function points<T extends { date: string }>(list: T[], value: (x: T) => number | undefined, range: Range, today: string): DataPoint[] {
  const from = rangeStart(range, today)
  return list
    .flatMap(x => { const v = value(x); return v === undefined || x.date < from ? [] : [{ date: x.date, value: v }] })
    .sort(byDate)
}

export const series = (ms: Measurement[], key: MeasureKey, range: Range, today: string) => points(ms, m => m[key], range, today)

export const pushUpSeries = (ms: Measurement[], kind: 'full' | 'knee', range: Range, today: string) =>
  points(ms, m => (m.pushUpKind === kind ? m.maxPushUps : undefined), range, today)

export const pulsePerType = (ss: Session[], type: SessionType, range: Range, today: string) =>
  points([...ss].sort(inOrder), s => (s.type === type ? s.avgPulse : undefined), range, today)

export function wattsPerKg(ms: Measurement[]): DataPoint[] {
  const weights = ms.filter(m => m.weightKg !== undefined).sort(byDate)
  return ms
    .filter(m => m.ftpWatts !== undefined)
    .sort(byDate)
    .flatMap(m => {
      const kg = weights.filter(w => w.date <= m.date).at(-1)?.weightKg
      return kg ? [{ date: m.date, value: Math.round((m.ftpWatts! / kg) * 100) / 100 }] : []
    })
}

export interface WeekMinutes { week: string; minutes: Record<SessionType, number> }
export function minutesPerWeek(ss: Session[], range: Range, today: string): WeekMinutes[] {
  if (!ss.length) return []
  const first = ss.map(s => s.date).sort()[0]
  const from = rangeStart(range, today)
  const last = [today, ...ss.map(s => s.date)].sort().at(-1)!
  const weeks: WeekMinutes[] = []
  for (let w = weekStart(first > from ? first : from); w <= last; w = addDays(w, 7))
    weeks.push({ week: w, minutes: { home: 0, spinning: 0, commute: 0, other: 0 } })
  const index = new Map(weeks.map(w => [w.week, w]))
  for (const s of ss) {
    const w = index.get(weekStart(s.date))
    if (w) w.minutes[s.type] += s.minutes
  }
  return weeks
}

const volume = (sets: SetResult[]) =>
  sets.reduce((sum, s) => sum + (s.reps ?? 0) * (s.kg ?? 0) * (s.weights ?? 1) * (s.sides ?? 1), 0)

/** Total kilos lifted in a session: reps × kilos, counting both hand weights and both sides. */
export const sessionVolumeKg = (s: Session) => volume(s.sets)

export const volumeSeries = (ss: Session[], range: Range, today: string) =>
  points([...ss].sort(inOrder), s => sessionVolumeKg(s) || undefined, range, today)

export interface ExercisePoint { date: string; sessionId: string; totalReps: number; topKg?: number; volumeKg: number; seconds: number }
export function exerciseProgress(ss: Session[], exerciseId: string, range: Range, today: string): ExercisePoint[] {
  const from = rangeStart(range, today)
  return ss
    .filter(s => s.date >= from)
    .sort(inOrder)
    .flatMap(s => {
      const sets = s.sets.filter(x => x.exerciseId === exerciseId)
      if (!sets.length) return []
      const kgs = sets.flatMap(x => (x.kg === undefined ? [] : [x.kg]))
      const p: ExercisePoint = {
        date: s.date, sessionId: s.id, volumeKg: volume(sets),
        totalReps: sets.reduce((n, x) => n + (x.reps ?? 0), 0),
        seconds: sets.reduce((n, x) => n + (x.seconds ?? 0), 0),
      }
      if (kgs.length) p.topKg = Math.max(...kgs)
      return [p]
    })
}

export interface BestSet { exerciseId: string; name: string; kg?: number; reps?: number; seconds?: number; date: string }
export function bestSets(ss: Session[]): BestSet[] {
  const best = new Map<string, BestSet>()
  const score = (s: { kg?: number; reps?: number; seconds?: number }) => [s.kg ?? 0, s.reps ?? 0, s.seconds ?? 0]
  for (const s of [...ss].sort(inOrder))
    for (const x of s.sets) {
      const old = best.get(x.exerciseId)
      const [a, b] = [score(x), old ? score(old) : [-1, 0, 0]]
      const i = a.findIndex((v, k) => v !== b[k])
      if (i >= 0 && a[i] > b[i])
        best.set(x.exerciseId, { exerciseId: x.exerciseId, name: x.exerciseName, kg: x.kg, reps: x.reps, seconds: x.seconds, date: s.date })
    }
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name, 'nb'))
}

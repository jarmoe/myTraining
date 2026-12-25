import { exerciseById } from '../domain/exercises'
import { num } from '../domain/format'
import type { RoutineItem, SessionType, SetResult } from '../domain/types'

export const TYPE_NAMES: Record<SessionType, string> = {
  home: 'Hjemmetrening', spinning: 'Spinning', commute: 'Sykkel til jobb', other: 'Annet',
}
export const EFFORT_NAMES = ['Veldig lett', 'Lett', 'Middels', 'Hardt', 'Veldig hardt']

export function itemText(i: RoutineItem): string {
  const ex = exerciseById.get(i.exerciseId)
  const side = ex?.perSide ? ' per side' : ''
  const amount = i.reps !== undefined ? `${i.reps} reps${side}` : `${i.seconds} sek${side}`
  const kg = i.kg === undefined ? '' : ` · ${ex?.weights === 2 ? '2 × ' : ''}${num(i.kg)} kg`
  return `${i.sets} × ${amount}${kg}`
}
export function setText(s: SetResult): string {
  const amount = s.reps !== undefined ? `${s.reps}` : `${s.seconds ?? 0} sek`
  const kg = s.kg === undefined ? '' : ` × ${s.weights === 2 ? '2 × ' : ''}${num(s.kg)} kg`
  return amount + kg
}
/** Sets of the same exercise in one line: "12, 12, 10 × 16 kg". */
export function setsText(sets: SetResult[]): string {
  const same = sets.every(s => s.kg === sets[0].kg && s.weights === sets[0].weights)
  const timed = sets[0].reps === undefined
  const amounts = sets.map(s => (timed ? s.seconds ?? 0 : s.reps)).join(', ')
  if (!same) return sets.map(setText).join(', ')
  const kg = sets[0].kg === undefined ? '' : ` × ${sets[0].weights === 2 ? '2 × ' : ''}${num(sets[0].kg)} kg`
  return `${amounts} ${timed ? 'sek' : 'reps'}${kg}`
}

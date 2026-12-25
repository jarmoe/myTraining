import { useEffect, useState } from 'react'
import { db, getSetting, newId, setSetting } from '../db'
import { localDate, localTime } from '../domain/dates'
import { exerciseById, EXERCISES } from '../domain/exercises'
import { inputNum, num } from '../domain/format'
import { parseDecimal } from '../domain/input'
import { sessionVolumeKg } from '../domain/stats'
import type { Session, SessionType, SetResult } from '../domain/types'
import { validateSession } from '../domain/validate'
import type { ActiveWorkout } from '../domain/workout'
import { removeWithUndo } from '../data'
import { Field, go, Header, IconButton, replace, Segmented, toast, useTexts } from '../ui/kit'
import { EFFORT_NAMES, TYPE_NAMES } from '../ui/labels'

const NUMBERS = ['minutes', 'avgPulse', 'maxPulse', 'kcal', 'km', 'avgWatts'] as const
type NumberKey = (typeof NUMBERS)[number]

async function initial(id: string, kind?: string): Promise<{ start: Partial<Session>; workout?: ActiveWorkout } | null> {
  if (id !== 'ny') { const s = await db.sessions.get(id); return s ? { start: s } : null }
  if (kind === 'ferdig') {
    const w = await getSetting<ActiveWorkout>('activeWorkout')
    if (!w) return null
    const begun = new Date(w.startedAt)
    // If the form is opened the day after, the time since the start says nothing.
    const minutes = Math.max(1, Math.round((Date.now() - w.startedAt) / 60000))
    return {
      workout: w,
      start: { date: localDate(begun), time: localTime(begun), type: 'home', name: w.routine.name, sets: w.results, minutes: minutes <= 240 ? minutes : undefined },
    }
  }
  return { start: { date: localDate(new Date()), type: (kind && kind in TYPE_NAMES ? kind : 'home') as SessionType, sets: [] } }
}

export function SessionForm({ id, kind }: { id: string; kind?: string }) {
  const [state, setState] = useState<Awaited<ReturnType<typeof initial>>>()
  useEffect(() => { void initial(id, kind).then(setState) }, [id, kind])
  if (state === undefined) return null
  if (state === null) return <Header title="Fant ikke økten" back={() => go('logg')} />
  return <Form id={id} start={state.start} workout={state.workout} />
}

interface SetText { exerciseId: string; exerciseName: string; amount: string; kg: string; timed: boolean; original?: SetResult }
const toText = (s: SetResult): SetText => ({
  exerciseId: s.exerciseId, exerciseName: s.exerciseName, timed: s.reps === undefined,
  amount: inputNum(s.reps ?? s.seconds), kg: inputNum(s.kg), original: s,
})

function readSet(t: SetText): SetResult | undefined {
  const amount = parseDecimal(t.amount)
  const kg = parseDecimal(t.kg)
  if (amount === undefined || !Number.isInteger(amount) || (t.kg.trim() && kg === undefined)) return undefined
  const ex = exerciseById.get(t.exerciseId)
  const r: SetResult = { exerciseId: t.exerciseId, exerciseName: t.exerciseName, [t.timed ? 'seconds' : 'reps']: amount }
  if (kg !== undefined) { r.kg = kg; r.weights = t.original?.weights ?? ex?.weights ?? 1 }
  if (t.original ? t.original.sides : ex?.perSide) r.sides = 2
  return r
}

function Form({ id, start, workout }: { id: string; start: Partial<Session>; workout?: ActiveWorkout }) {
  const f = useTexts<NumberKey | 'date' | 'time' | 'name' | 'note'>({
    date: start.date, time: start.time ?? '', name: start.name ?? '', note: start.note ?? '',
    ...Object.fromEntries(NUMBERS.map(k => [k, start[k]])),
  })
  const [type, setType] = useState<SessionType>(start.type ?? 'home')
  const [effort, setEffort] = useState(start.effort)
  const [sets, setSets] = useState<SetText[]>(() => (start.sets ?? []).map(toText))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const ride = type === 'spinning' || type === 'commute'
  const read = sets.map(readSet)

  const save = async () => {
    const e: Record<string, string> = {}
    const s: Partial<Session> = { id: id === 'ny' ? newId() : id, type, date: f.get('date'), time: f.get('time') || localTime(new Date()) }
    for (const k of NUMBERS) {
      if (!f.get(k).trim()) continue
      const v = parseDecimal(f.get(k))
      if (v === undefined) e[k] = 'Skriv et tall'
      else s[k] = v
    }
    if (read.some(r => !r)) e.sets = 'Fyll inn hele tall for alle sett, eller fjern de tomme'
    Object.assign(s, { name: f.get('name').trim() || TYPE_NAMES[type], sets: read.filter(r => r !== undefined) })
    if (f.get('note').trim()) s.note = f.get('note').trim()
    if (effort) s.effort = effort
    const all = { ...validateSession(s), ...e }
    setErrors(all)
    if (Object.keys(all).length) { toast('Sjekk feltene som er merket'); return }
    await db.transaction('rw', db.sessions, db.settings, async () => {
      await db.sessions.put(s as Session)
      if (workout) await setSetting('activeWorkout', undefined)
    })
    toast('Økten er lagret')
    replace('logg')
  }
  const field = (k: NumberKey, label: string, unit?: string) =>
    <Field label={label} unit={unit} value={f.get(k)} onChange={v => f.set(k, v)} error={errors[k]} />
  const setAt = (i: number, change: Partial<SetText>) => setSets(sets.map((s, k) => (k === i ? { ...s, ...change } : s)))
  const volume = sessionVolumeKg({ sets: read.filter(r => r !== undefined) } as Session)

  return (
    <>
      <Header
        title={workout ? 'Bra jobbet!' : id === 'ny' ? 'Ny økt' : 'Endre økt'}
        sub={workout ? `${workout.routine.name}, ${workout.results.length} sett${volume ? `, ${num(volume, 0)} kilo løftet` : ''}` : undefined}
        back={() => go(workout ? 'i-dag' : id === 'ny' ? 'i-dag' : 'logg')}
      />
      <form className="page" onSubmit={e => { e.preventDefault(); void save() }}>
        {!workout && (
          <div className="field"><span className="label">Type</span>
            <Segmented label="Type økt" value={type} options={Object.entries(TYPE_NAMES) as [SessionType, string][]} onChange={setType} />
          </div>
        )}
        <section>
          <h2>Fra Garmin</h2>
          <div className="fields">
            {field('minutes', 'Varighet', 'min')}
            {field('avgPulse', 'Snittpuls', 'slag/min')}
            {field('maxPulse', 'Makspuls', 'slag/min')}
            {field('kcal', 'Kalorier', 'kcal')}
            {(ride || type === 'other' || start.km !== undefined) && field('km', 'Distanse', 'km')}
            {(ride || start.avgWatts !== undefined) && field('avgWatts', 'Snitteffekt', 'watt')}
          </div>
        </section>
        <div className="field"><span className="label">Hvor hardt var det?</span>
          <div className="effort" role="group" aria-label="Hvor hardt var det?">
            {EFFORT_NAMES.map((n, i) => {
              const v = (i + 1) as Session['effort']
              return <button type="button" key={n} aria-pressed={effort === v} onClick={() => setEffort(effort === v ? undefined : v)}><b>{v}</b>{n}</button>
            })}
          </div>
        </div>
        {(type === 'home' || sets.length > 0) && (
          <section>
            <h2>Sett</h2>
            {sets.length > 0 && (
              <ul className="sets">
                {sets.map((s, i) => (
                  <li key={i}>
                    <span>{s.exerciseName}</span>
                    <label><input inputMode="numeric" aria-label={`${s.exerciseName}, ${s.timed ? 'sekunder' : 'reps'}, sett ${i + 1}`} value={s.amount} aria-invalid={!read[i]} onChange={e => setAt(i, { amount: e.target.value })} />{s.timed ? 'sek' : 'reps'}</label>
                    {(s.original?.kg !== undefined || exerciseById.get(s.exerciseId)?.defaults.kg !== undefined) &&
                      <label><input inputMode="decimal" aria-label={`${s.exerciseName}, kilo, sett ${i + 1}`} value={s.kg} onChange={e => setAt(i, { kg: e.target.value })} />kg</label>}
                    <IconButton name="close" label={`Fjern sett ${i + 1}`} onClick={() => setSets(sets.filter((_, k) => k !== i))} />
                  </li>
                ))}
              </ul>
            )}
            {errors.sets && <p className="error">{errors.sets}</p>}
            <select className="wide" aria-label="Legg til sett" value="" onChange={e => {
              const ex = exerciseById.get(e.target.value)
              if (!ex) return
              const same = sets.findLast(s => s.exerciseId === ex.id)
              setSets([...sets, same ? { ...same, original: undefined } : toTextFor(ex.id)])
            }}>
              <option value="">Legg til et sett</option>
              {[...EXERCISES].sort((a, b) => a.name.localeCompare(b.name, 'nb')).map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </section>
        )}
        <section>
          <h2>Detaljer</h2>
          <div className="fields">
            <Field label="Navn" type="text" value={f.get('name')} onChange={v => f.set('name', v)} />
            <Field label="Dato" type="date" value={f.get('date')} onChange={v => f.set('date', v)} error={errors.date} />
            <Field label="Klokkeslett" type="time" value={f.get('time')} onChange={v => f.set('time', v)} hint={id === 'ny' && !workout ? 'Tomt betyr nå' : undefined} />
          </div>
          <div className="field"><label htmlFor="note">Notat</label><textarea id="note" rows={2} value={f.get('note')} onChange={e => f.set('note', e.target.value)} /></div>
        </section>
        <button className="primary wide">Lagre økten</button>
        {id !== 'ny' && <button type="button" className="danger" onClick={() => { void removeWithUndo(db.sessions, start as Session, 'Økten er slettet'); go('logg') }}>Slett økten</button>}
      </form>
    </>
  )
}

function toTextFor(id: string): SetText {
  const e = exerciseById.get(id)!
  return { exerciseId: id, exerciseName: e.name, timed: e.defaults.reps === undefined, amount: String(e.defaults.reps ?? e.defaults.seconds), kg: inputNum(e.defaults.kg) }
}

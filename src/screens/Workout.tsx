import { useEffect, useRef, useState } from 'react'
import { getSetting, setSetting } from '../db'
import { exerciseById, type Exercise } from '../domain/exercises'
import { clock } from '../domain/format'
import type { Routine, RoutineItem, SetResult } from '../domain/types'
import { addRest, finishSet, goTo, lastTime, remaining, skipRest, startWorkout, undoSet, type ActiveWorkout } from '../domain/workout'
import { useSessions } from '../data'
import { Figure } from '../figure/Figure'
import { beep, unlockSound, useAwake } from '../ui/device'
import { go, Header, replace, Stepper, toast } from '../ui/kit'
import { itemText, setsText } from '../ui/labels'
import { ExerciseSteps } from './Exercises'

export async function beginWorkout(routine: Routine) {
  unlockSound()
  if (await getSetting<ActiveWorkout>('activeWorkout')) {
    toast('Du har allerede en økt i gang.', { label: 'Åpne den', run: () => go('trening') })
    return
  }
  await setSetting('activeWorkout', startWorkout(routine, Date.now()))
  go('trening')
}

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!active) return
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [active])
  return now
}

/** Start and count down a hold. With two sides it stops in between, so there is time to switch. */
function Hold({ item, exercise, onDone }: { item: RoutineItem; exercise: Exercise; onDone: (seconds: number) => void }) {
  const total = item.seconds ?? 30
  const [side, setSide] = useState(1)
  const [endsAt, setEndsAt] = useState<number>()
  const first = useRef(0)
  const now = useNow(endsAt !== undefined)
  const left = endsAt === undefined ? total : Math.min(total, Math.max(0, Math.ceil((endsAt - now) / 1000)))
  const sides = exercise.perSide ? 2 : 1

  const stop = (seconds: number) => {
    setEndsAt(undefined)
    if (side < sides) { first.current = seconds; setSide(2) }
    else onDone(sides === 2 ? Math.min(first.current, seconds) : seconds)
  }
  const done = useRef(stop)
  done.current = stop
  useEffect(() => {
    if (endsAt !== undefined && left === 0) { beep(); done.current(total) }
  }, [endsAt, left, total])

  return (
    <div className="hold">
      <p className="big-clock" role="timer">{clock(left)}</p>
      {endsAt === undefined
        ? <button className="primary wide" onClick={() => { unlockSound(); setEndsAt(Date.now() + total * 1000) }}>
            {sides === 2 ? (side === 1 ? 'Start første side' : 'Start andre side') : 'Start tiden'}
          </button>
        : <button className="wide" onClick={() => stop(Math.max(1, total - left))}>Stopp her</button>}
    </div>
  )
}

function RepSet({ item, exercise, previous, onDone }: { item: RoutineItem; exercise: Exercise; previous?: SetResult; onDone: (r: Pick<SetResult, 'reps' | 'kg'>) => void }) {
  const [reps, setReps] = useState(item.reps ?? 10)
  const [kg, setKg] = useState(previous?.kg ?? item.kg)
  return (
    <>
      <div className="steppers wide-steppers">
        <Stepper label={exercise.perSide ? 'Reps per side' : 'Reps'} value={reps} min={0} max={200} onChange={setReps} />
        {exercise.equipment === 'dumbbells' && kg !== undefined &&
          <Stepper label={exercise.weights === 2 ? 'Kilo per vekt' : 'Kilo'} unit="kg" value={kg} min={1} max={6} step={0.5} onChange={setKg} />}
      </div>
      <button className="primary wide" onClick={() => onDone(kg === undefined ? { reps } : { reps, kg })}>Sett ferdig</button>
    </>
  )
}

export function Workout() {
  const [w, setW] = useState<ActiveWorkout | null>()
  const [leaving, setLeaving] = useState(false)
  const sessions = useSessions() ?? []
  const lastChange = useRef(0)
  useAwake()
  useEffect(() => { void getSetting<ActiveWorkout>('activeWorkout').then(x => setW(x ?? null)) }, [])
  useEffect(() => { if (w?.phase === 'done') replace('okt', 'ny', 'ferdig') }, [w])

  const resting = w?.phase === 'rest'
  const now = useNow(!!resting)
  const left = w ? remaining(w, now) : 0
  // Saved before it is shown, so a set that looks finished is never lost if the app closes right after.
  const update = (next: ActiveWorkout) => {
    lastChange.current = Date.now()
    setSetting('activeWorkout', next)
      .catch(() => toast('Settet ble ikke lagret på telefonen. Ikke lukk appen før økten er ferdig.'))
      .finally(() => setW(next))
  }
  const restOver = useRef(() => {})
  restOver.current = () => { if (w) { beep(); update(skipRest(w)) } }
  // `now` can be older than the start of the rest, so the clock is asked again before the rest ends.
  useEffect(() => { if (w && resting && left === 0 && remaining(w, Date.now()) === 0) restOver.current() }, [resting, left, w])

  const unknown = !!w && w.phase !== 'done' && !exerciseById.has(w.routine.items[w.itemIndex]?.exerciseId)
  const skipUnknown = useRef(() => {})
  skipUnknown.current = () => { if (w) update(goTo(w, w.itemIndex + 1)) }
  useEffect(() => { if (unknown) skipUnknown.current() }, [unknown, w])

  if (w === undefined || w?.phase === 'done' || unknown) return null
  if (w === null) return <><Header title="Ingen økt i gang" back={() => go('i-dag')} /><div className="page"><p className="empty">Velg en rutine for å starte.</p></div></>

  const item = w.routine.items[w.itemIndex]
  const exercise = exerciseById.get(item.exerciseId)!

  // A double tap must not finish the next set as well.
  const guarded = (f: () => void) => { if (Date.now() - lastChange.current > 500) f() }
  const finish = (r: Pick<SetResult, 'reps' | 'seconds' | 'kg'>) => guarded(() => update(finishSet(w, r, Date.now())))
  const doneHere = w.results.filter((_, i) => w.done[i].itemIndex === w.itemIndex)
  const last = lastTime(sessions, exercise.id)
  const total = w.routine.items.reduce((n, i) => n + i.sets, 0)

  return (
    <div className={resting ? 'workout resting' : 'workout'}>
      <div className="workout-top">
        <progress value={w.results.length} max={total} aria-label="Fremdrift" />
        <button className="quiet" onClick={() => setLeaving(!leaving)} aria-expanded={leaving}>Avslutt</button>
      </div>
      {leaving && (
        <div className="panel" role="group" aria-label="Avslutt økten">
          <button onClick={() => go('i-dag')}>Ta pause og fortsett senere</button>
          {w.results.length > 0 && <button onClick={() => update({ ...w, phase: 'done', phaseEndsAt: undefined })}>Avslutt nå og lagre det som er gjort</button>}
          <button className="danger" onClick={() => {
            void setSetting('activeWorkout', undefined)
            go('i-dag')
            toast('Økten er forkastet', { label: 'Angre', run: () => { void setSetting('activeWorkout', w); go('trening') } })
          }}>Forkast økten</button>
          <button className="quiet" onClick={() => setLeaving(false)}>Fortsett økten</button>
        </div>
      )}
      <div className="stage big"><Figure exercise={exercise} playing={!leaving} /></div>
      <div className="workout-body">
        {resting && (
          <div className="rest">
            <p>Pause</p>
            <p className="big-clock" role="timer">{clock(left)}</p>
            <div className="actions">
              <button onClick={() => update(addRest(w, 15, Date.now()))}>+15 sek</button>
              <button className="primary" onClick={() => guarded(() => update(skipRest(w)))}>Start neste sett</button>
            </div>
          </div>
        )}
        <h1>{resting && <small>Neste: </small>}{exercise.name}</h1>
        <p className="where">Sett {w.setIndex + 1} av {item.sets} · øvelse {w.itemIndex + 1} av {w.routine.items.length}</p>
        {!resting && (item.reps === undefined
          ? <Hold key={`${w.itemIndex}-${w.setIndex}`} item={item} exercise={exercise} onDone={seconds => finish({ seconds })} />
          : <RepSet key={`${w.itemIndex}-${w.setIndex}`} item={item} exercise={exercise} previous={doneHere.at(-1)} onDone={finish} />)}
        <dl className="facts">
          <div><dt>Mål</dt><dd>{itemText(item)}</dd></div>
          <div><dt>Sist</dt><dd>{last.length ? setsText(last) : 'Første gang'}</dd></div>
          {doneHere.length > 0 && <div><dt>I dag</dt><dd>{setsText(doneHere)}</dd></div>}
        </dl>
        <details><summary>Slik gjør du det</summary><ExerciseSteps exercise={exercise} /></details>
        <div className="actions">
          <button className="quiet" disabled={!w.results.length} onClick={() => update(undoSet(w))}>Angre forrige sett</button>
          <button className="quiet" onClick={() => {
            // Skipping everything leaves nothing to save.
            const next = goTo(w, w.itemIndex + 1)
            if (next.phase === 'done' && !next.results.length) { void setSetting('activeWorkout', undefined); go('i-dag'); return }
            update(next)
          }}>Hopp over øvelsen</button>
        </div>
      </div>
    </div>
  )
}

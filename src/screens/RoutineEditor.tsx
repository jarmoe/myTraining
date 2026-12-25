import { useEffect, useRef, useState } from 'react'
import { db, newId } from '../db'
import { exerciseById } from '../domain/exercises'
import { count } from '../domain/format'
import { copyRoutine, estimateMinutes, itemFor } from '../domain/routines'
import type { Routine, RoutineItem } from '../domain/types'
import { removeWithUndo } from '../data'
import { StillFigure } from '../figure/Figure'
import { go, Header, IconButton, Stepper, toast } from '../ui/kit'
import { ExerciseList } from './Exercises'

export function RoutineEditor({ id }: { id: string }) {
  const [routine, setRoutine] = useState<Routine | null>()
  const [picking, setPicking] = useState(false)
  const deleted = useRef(false)
  useEffect(() => { void db.routines.get(id).then(r => setRoutine(r ?? null)) }, [id])

  if (routine === undefined) return <Header title="Rutine" back={() => go('rutiner')} />
  if (routine === null) return <Header title="Fant ikke rutinen" back={() => go('rutiner')} />

  // Every change is saved at once, so nothing is lost if the app is closed.
  const save = (r: Routine) => { setRoutine(r); if (!deleted.current) void db.routines.put({ ...r, name: r.name.trim() || 'Uten navn' }) }
  const setItem = (k: number, change: Partial<RoutineItem>) => save({ ...routine, items: routine.items.map((x, i) => (i === k ? { ...x, ...change } : x)) })
  const move = (k: number, by: number) => {
    const items = [...routine.items]
    ;[items[k], items[k + by]] = [items[k + by], items[k]]
    save({ ...routine, items })
  }
  const removeItem = (k: number) => {
    const before = routine
    save({ ...routine, items: routine.items.filter((_, i) => i !== k) })
    toast('Øvelsen er fjernet', { label: 'Angre', run: () => save(before) })
  }

  if (picking)
    return (
      <>
        <Header title="Velg øvelser" sub={`${routine.items.length} i ${routine.name}`} back={() => setPicking(false)} />
        <div className="page">
          <ExerciseList picked={e => routine.items.filter(i => i.exerciseId === e.id).length} onPick={e => save({ ...routine, items: [...routine.items, itemFor(e.id)] })} />
          <div className="bottom-bar"><button className="primary wide" onClick={() => setPicking(false)}>Ferdig</button></div>
        </div>
      </>
    )

  return (
    <>
      <Header title={routine.name || 'Uten navn'} sub={`${count(routine.items.length, 'øvelse', 'øvelser')} · ca. ${estimateMinutes(routine)} min`} back={() => go('rutiner')} />
      <div className="page">
        <div className="field">
          <label htmlFor="routine-name">Navn</label>
          <div className="field-box"><input id="routine-name" value={routine.name} maxLength={40} onChange={e => save({ ...routine, name: e.target.value })} /></div>
        </div>
        <ol className="items">
          {routine.items.map((item, k) => {
            const e = exerciseById.get(item.exerciseId)
            if (!e) return null
            return (
              <li key={k}>
                <div className="item-head">
                  <span className="stage small"><StillFigure exercise={e} /></span>
                  <strong>{e.name}{e.perSide && <small> per side</small>}</strong>
                  <IconButton name="up" label={`Flytt ${e.name} opp`} disabled={k === 0} onClick={() => move(k, -1)} />
                  <IconButton name="down" label={`Flytt ${e.name} ned`} disabled={k === routine.items.length - 1} onClick={() => move(k, 1)} />
                  <IconButton name="close" label={`Fjern ${e.name}`} onClick={() => removeItem(k)} />
                </div>
                <div className="steppers">
                  <Stepper label="Sett" value={item.sets} min={1} max={10} onChange={sets => setItem(k, { sets })} />
                  {item.reps !== undefined
                    ? <Stepper label="Reps" value={item.reps} min={1} max={100} onChange={reps => setItem(k, { reps })} />
                    : <Stepper label="Tid" unit="sek" value={item.seconds ?? 30} min={5} max={600} step={5} onChange={seconds => setItem(k, { seconds })} />}
                  {e.equipment === 'dumbbells' && <Stepper label="Vekt" unit="kg" value={item.kg ?? 1} min={1} max={6} step={0.5} onChange={kg => setItem(k, { kg })} />}
                  <Stepper label="Pause" unit="sek" value={item.restSeconds} min={0} max={300} step={5} onChange={restSeconds => setItem(k, { restSeconds })} />
                </div>
              </li>
            )
          })}
        </ol>
        {!routine.items.length && <p className="empty">Rutinen er tom. Legg til den første øvelsen.</p>}
        <button className="primary wide" onClick={() => setPicking(true)}>Legg til øvelser</button>
        <div className="actions end">
          <button onClick={() => {
            const c = { ...copyRoutine(routine, newId()), name: `${routine.name} (kopi)` }
            void db.routines.put(c).then(() => { go('rutine', c.id); toast('Kopien er klar') })
          }}>Lag kopi</button>
          <button className="danger" onClick={() => { deleted.current = true; void removeWithUndo(db.routines, routine, 'Rutinen er slettet'); go('rutiner') }}>Slett rutinen</button>
        </div>
      </div>
    </>
  )
}

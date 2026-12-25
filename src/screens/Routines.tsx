import { db, newId } from '../db'
import { today, weekday } from '../domain/dates'
import { count, WEEKDAYS } from '../domain/format'
import { copyRoutine, estimateMinutes, READY_MADE } from '../domain/routines'
import type { PlanEntry, Routine, Weekday } from '../domain/types'
import { findRoutine, savePlan, usePlan, useRoutines } from '../data'
import { exerciseById } from '../domain/exercises'
import { StillFigure } from '../figure/Figure'
import { go, Header, IconButton } from '../ui/kit'
import { TYPE_NAMES } from '../ui/labels'
import { beginWorkout } from './Workout'

export function RoutineCard({ routine, children }: { routine: Routine; children?: React.ReactNode }) {
  return (
    <article className="routine">
      <div className="strip" aria-hidden="true">
        {routine.items.slice(0, 5).map((i, k) => {
          const e = exerciseById.get(i.exerciseId)
          return e && <StillFigure key={k} exercise={e} />
        })}
      </div>
      <h3>{routine.name}</h3>
      <p>{count(routine.items.length, 'øvelse', 'øvelser')} · ca. {estimateMinutes(routine)} min</p>
      <div className="actions">
        <button className="primary" disabled={!routine.items.length} onClick={() => void beginWorkout(routine)}>Start</button>
        {children}
      </div>
    </article>
  )
}

function WeekPlanEditor({ routines }: { routines: Routine[] }) {
  const plan = usePlan()
  if (!plan) return null
  const now = weekday(today())
  const name = (e: PlanEntry) => (e.kind === 'ride' ? TYPE_NAMES[e.type] : findRoutine(routines, e.routineId)?.name)
  const add = (day: Weekday, value: string) => savePlan(p => {
    p[day].push(value === 'spinning' || value === 'commute' ? { kind: 'ride', type: value } : { kind: 'routine', routineId: value })
  })
  return (
    <ul className="week">
      {WEEKDAYS.map((label, i) => {
        const day = i as Weekday
        return (
          <li key={label} className={day === now ? 'now' : undefined}>
            <b>{label}</b>
            <div className="chips">
              {plan[day].map((e, k) => {
                const n = name(e)
                return n && (
                  <span className="chip" key={k}>{n}
                    <IconButton name="close" label={`Fjern ${n} fra ${label.toLowerCase()}`} onClick={() => void savePlan(p => { p[day].splice(k, 1) })} />
                  </span>
                )
              })}
            </div>
            <select aria-label={`Legg til på ${label.toLowerCase()}`} value="" onChange={e => void add(day, e.target.value)}>
              <option value="">Legg til</option>
              {routines.length > 0 && <optgroup label="Mine rutiner">{routines.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</optgroup>}
              <optgroup label="Ferdige rutiner">{READY_MADE.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</optgroup>
              <optgroup label="Sykkel"><option value="spinning">Spinning</option><option value="commute">Sykkel til jobb</option></optgroup>
            </select>
          </li>
        )
      })}
    </ul>
  )
}

export function Routines() {
  const routines = useRoutines()
  const create = async () => {
    const r: Routine = { id: newId(), name: 'Ny rutine', items: [] }
    await db.routines.put(r)
    go('rutine', r.id)
  }
  const copy = async (r: Routine) => {
    const c = copyRoutine(r, newId())
    c.name = `${r.name} (min)`
    await db.routines.put(c)
    go('rutine', c.id)
  }
  if (!routines) return <Header title="Rutiner" />
  return (
    <>
      <Header title="Rutiner" />
      <div className="page">
        <section>
          <div className="section-head"><h2>Mine rutiner</h2><button onClick={() => void create()}>Ny rutine</button></div>
          {routines.length
            ? <div className="cards">{routines.map(r => <RoutineCard key={r.id} routine={r}><button onClick={() => go('rutine', r.id)}>Endre</button></RoutineCard>)}</div>
            : <p className="empty">Lag din egen, eller kopier en av de ferdige under og gjør den til din.</p>}
        </section>
        <section>
          <h2>Ferdige rutiner</h2>
          <div className="cards">{READY_MADE.map(r => <RoutineCard key={r.id} routine={r}><button onClick={() => void copy(r)}>Kopier og endre</button></RoutineCard>)}</div>
        </section>
        <section>
          <h2>Ukeplan</h2>
          <WeekPlanEditor routines={routines} />
        </section>
      </div>
    </>
  )
}

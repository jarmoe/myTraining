import { useState } from 'react'
import { db } from '../db'
import { EQUIPMENT_NAMES, exerciseById, EXERCISES, GROUP_NAMES, type Exercise, type Group } from '../domain/exercises'
import { itemFor } from '../domain/routines'
import { lastTime } from '../domain/workout'
import type { Equipment } from '../domain/types'
import { useRoutines, useSessions } from '../data'
import { Figure, StillFigure, useReducedMotion } from '../figure/Figure'
import { go, Header, Icon, toast } from '../ui/kit'
import { itemText, setsText } from '../ui/labels'

/** The searchable list, used both for browsing and for adding to a routine. */
export function ExerciseList({ onPick, picked }: { onPick: (e: Exercise) => void; picked?: (e: Exercise) => number }) {
  const [text, setText] = useState('')
  const [equipment, setEquipment] = useState<Equipment | ''>('')
  const [group, setGroup] = useState<Group | ''>('')
  const list = EXERCISES.filter(e =>
    (!equipment || e.equipment === equipment) && (!group || e.group === group) &&
    e.name.toLowerCase().includes(text.trim().toLowerCase()))
  return (
    <>
      <div className="filters">
        <input type="search" aria-label="Søk etter øvelse" placeholder="Søk etter øvelse" value={text} onChange={e => setText(e.target.value)} />
        <select aria-label="Utstyr" value={equipment} onChange={e => setEquipment(e.target.value as Equipment | '')}>
          <option value="">Alt utstyr</option>
          {Object.entries(EQUIPMENT_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Muskelgruppe" value={group} onChange={e => setGroup(e.target.value as Group | '')}>
          <option value="">Alle typer</option>
          {Object.entries(GROUP_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <ul className="exercise-grid">
        {list.map(e => {
          const n = picked?.(e) ?? 0
          return (
            <li key={e.id}>
              <button onClick={() => onPick(e)}>
                <span className="stage"><StillFigure exercise={e} />{n > 0 && <b className="count">{n}</b>}</span>
                <strong>{e.name}</strong>
                <small>{GROUP_NAMES[e.group]} · {EQUIPMENT_NAMES[e.equipment].toLowerCase()}</small>
              </button>
            </li>
          )
        })}
      </ul>
      {!list.length && <p className="empty">Ingen øvelser passer. Prøv et annet søk eller filter.</p>}
    </>
  )
}

export function Exercises() {
  return <><Header title="Øvelser" /><div className="page"><ExerciseList onPick={e => go('ovelse', e.id)} /></div></>
}

export function ExerciseSteps({ exercise }: { exercise: Exercise }) {
  return (
    <>
      <ol className="steps">{exercise.steps.map(s => <li key={s}>{s}</li>)}</ol>
      <p className="avoid"><strong>Vanlig feil:</strong> {exercise.avoid}</p>
    </>
  )
}

export function ExerciseDetail({ id }: { id: string }) {
  const [playing, setPlaying] = useState(true)
  const reduced = useReducedMotion()
  const routines = useRoutines() ?? []
  const last = lastTime(useSessions() ?? [], id)
  const e = exerciseById.get(id)
  if (!e) return <Header title="Fant ikke øvelsen" back={() => go('ovelser')} />
  const add = async (routineId: string) => {
    const r = routines.find(x => x.id === routineId)
    if (!r) return
    await db.routines.put({ ...r, items: [...r.items, itemFor(e.id)] })
    toast(`Lagt til i ${r.name}`)
  }
  return (
    <>
      <Header title={e.name} sub={`${GROUP_NAMES[e.group]} · ${EQUIPMENT_NAMES[e.equipment].toLowerCase()}`} back={() => go('ovelser')} />
      <div className="stage big">
        <Figure exercise={e} playing={playing} />
        {!reduced && (
          <button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Stopp animasjonen' : 'Spill animasjonen'}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
        )}
      </div>
      <div className="page">
        <ExerciseSteps exercise={e} />
        <dl className="facts">
          <div><dt>Forslag</dt><dd>{itemText(itemFor(e.id))}</dd></div>
          <div><dt>Sist</dt><dd>{last.length ? setsText(last) : 'Ikke gjort ennå'}</dd></div>
        </dl>
        {routines.length > 0 && (
          <select className="wide" aria-label="Legg til i rutine" value="" onChange={ev => void add(ev.target.value)}>
            <option value="">Legg til i en rutine</option>
            {routines.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        )}
      </div>
    </>
  )
}

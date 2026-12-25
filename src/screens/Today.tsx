import { addDays, today, weekStart } from '../domain/dates'
import { longDate, num } from '../domain/format'
import { planFor, READY_MADE } from '../domain/routines'
import { sessionVolumeKg } from '../domain/stats'
import { dueMeasurements, type DueKey } from '../domain/validate'
import { exerciseById } from '../domain/exercises'
import { findRoutine, useActiveWorkout, useMeasurements, usePlan, useRoutines, useSessions, useSetting } from '../data'
import { setSetting } from '../db'
import { Figure } from '../figure/Figure'
import { isIphone, isStandalone } from '../ui/device'
import { go, Header, IconButton } from '../ui/kit'
import { TYPE_NAMES } from '../ui/labels'
import { RoutineCard } from './Routines'
import { beginWorkout } from './Workout'
import type { Routine } from '../domain/types'
import { estimateMinutes } from '../domain/routines'

const DUE: Record<DueKey, string> = {
  waist: 'Mål midjen', reach: 'Ta bevegelighetstesten', maxTest: 'Ta makstesten i armhevinger og planke',
}

function Hero({ routine, done }: { routine: Routine; done: boolean }) {
  const ex = routine.items.map(i => exerciseById.get(i.exerciseId)).find(e => e?.equipment !== 'none') ?? exerciseById.get(routine.items[0]?.exerciseId)
  return (
    <section className="hero">
      {ex && <Figure exercise={ex} playing />}
      <div>
        <h2>{routine.name}</h2>
        <p>{done ? 'Gjort i dag. Bra jobbet!' : `${routine.items.length} øvelser · ca. ${estimateMinutes(routine)} min`}</p>
        <button className="ink wide" disabled={!routine.items.length} onClick={() => void beginWorkout(routine)}>{done ? 'Ta den en gang til' : 'Start økten'}</button>
      </div>
    </section>
  )
}

export function Today() {
  const [sessions, measurements, routines, plan] = [useSessions(), useMeasurements(), useRoutines(), usePlan()]
  const active = useActiveWorkout()
  const skipped = useSetting<Partial<Record<DueKey, string>>>('skipped')
  const lastBackup = useSetting<string>('lastBackup')
  const d = today()
  const header = (
    <Header title="I dag" sub={longDate(d)}><IconButton name="settings" label="Innstillinger" onClick={() => go('innstillinger')} /></Header>
  )
  if (!sessions || !measurements || !routines || !plan || active === undefined || skipped === undefined || lastBackup === undefined) return header

  const planned = planFor(plan, d)
  const todays = planned.flatMap(e => (e.kind === 'routine' ? findRoutine(routines, e.routineId) ?? [] : []))
  const rides = planned.flatMap(e => (e.kind === 'ride' ? [e.type] : []))
  const doneToday = sessions.filter(s => s.date === d)
  const from = weekStart(d)
  const week = sessions.filter(s => s.date >= from && s.date < addDays(from, 7))
  const due = dueMeasurements(measurements, skipped ?? {}, d)
  const entries = [...sessions, ...measurements].map(x => x.date).sort()
  const since = lastBackup ?? entries[0]
  const backupDue = since !== undefined && since <= addDays(d, -30) && entries.some(e => e >= since)

  return (
    <>
      {header}
      {active && active.phase !== 'done' && (
        <section className="hero slim"><div>
          <h2>Økt i gang</h2><p>{active.routine.name}, {active.results.length} sett gjort</p>
          <button className="ink wide" onClick={() => go('trening')}>Fortsett</button>
        </div></section>
      )}
      {active?.phase === 'done' && (
        <section className="hero slim"><div>
          <h2>Økten er ikke lagret</h2><p>{active.routine.name}, {active.results.length} sett gjort</p>
          <button className="ink wide" onClick={() => go('okt', 'ny', 'ferdig')}>Fyll inn og lagre</button>
        </div></section>
      )}
      {!active && todays.map((r, i) => <Hero key={i} routine={r} done={doneToday.some(s => s.name === r.name)} />)}
      <div className="page">
        {rides.map((type, i) => (
          <div className="row-card" key={i}>
            <div><strong>{TYPE_NAMES[type]}</strong><p>{doneToday.some(s => s.type === type) ? 'Logget i dag' : 'På planen i dag'}</p></div>
            <button className="primary" onClick={() => go('okt', 'ny', type)}>Logg turen</button>
          </div>
        ))}
        {!active && !todays.length && (
          <section>
            <h2>{rides.length ? 'Eller tren hjemme' : 'Ingenting på planen i dag'}</h2>
            <p className="lead">Start en rutine nå, eller <a href="#rutiner">lag en ukeplan</a>.</p>
            <div className="cards">{(routines.length ? routines : READY_MADE).map(r => <RoutineCard key={r.id} routine={r} />)}</div>
          </section>
        )}
        <section>
          <h2>Legg inn</h2>
          <div className="quick">
            <button onClick={() => go('maling', 'ny')}>Vekt og målinger</button>
            <button onClick={() => go('okt', 'ny', 'spinning')}>Sykkeltur</button>
            <button onClick={() => go('okt', 'ny', 'home')}>Annen økt</button>
          </div>
        </section>
        {due.length > 0 && (
          <section>
            <h2>På tide å måle</h2>
            <ul className="list">
              {due.map(k => (
                <li key={k} className="row-card">
                  <strong>{DUE[k]}</strong>
                  <div className="actions">
                    <button className="quiet" onClick={() => void setSetting('skipped', { ...skipped, [k]: d })}>Hopp over</button>
                    <button onClick={() => go('maling', k)}>Mål nå</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2>Denne uken</h2>
          <dl className="numbers">
            <div><dd>{week.length}</dd><dt>{week.length === 1 ? 'økt' : 'økter'}</dt></div>
            <div><dd>{num(week.reduce((n, s) => n + s.minutes, 0), 0)}</dd><dt>minutter</dt></div>
            <div><dd>{num(week.reduce((n, s) => n + sessionVolumeKg(s), 0), 0)}</dd><dt>kilo løftet</dt></div>
          </dl>
        </section>
        {backupDue && (
          <div className="row-card">
            <div><strong>Ta en sikkerhetskopi</strong><p>Det er over 30 dager siden sist.</p></div>
            <button onClick={() => go('innstillinger')}>Åpne</button>
          </div>
        )}
        {isIphone() && !isStandalone() && (
          <div className="row-card">
            <div><strong>Legg appen på Hjem-skjermen</strong><p>Da virker den uten nett, og dataene er tryggere.</p></div>
            <button onClick={() => go('innstillinger')}>Vis hvordan</button>
          </div>
        )}
      </div>
    </>
  )
}

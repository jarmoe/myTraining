import { useEffect } from 'react'
import { Exercises, ExerciseDetail } from './screens/Exercises'
import { Log } from './screens/Log'
import { MeasurementForm } from './screens/MeasurementForm'
import { RoutineEditor } from './screens/RoutineEditor'
import { Routines } from './screens/Routines'
import { SessionForm } from './screens/SessionForm'
import { Settings } from './screens/Settings'
import { Statistics } from './screens/Statistics'
import { Today } from './screens/Today'
import { Workout } from './screens/Workout'
import { go, Icon, Toast, useRoute } from './ui/kit'

const TABS = [
  ['i-dag', 'I dag', 'today'], ['rutiner', 'Rutiner', 'routines'], ['ovelser', 'Øvelser', 'exercises'],
  ['logg', 'Logg', 'log'], ['statistikk', 'Statistikk', 'stats'],
] as const
/** Screens that belong under a tab but have their own address. */
const PARENT: Record<string, string> = { rutine: 'rutiner', ovelse: 'ovelser', maling: 'logg', okt: 'logg', innstillinger: 'i-dag' }

function Screen({ route: [name = 'i-dag', a, b] }: { route: string[] }) {
  switch (name) {
    case 'rutiner': return <Routines />
    case 'rutine': return <RoutineEditor key={a} id={a} />
    case 'ovelser': return <Exercises />
    case 'ovelse': return <ExerciseDetail key={a} id={a} />
    case 'logg': return <Log />
    case 'statistikk': return <Statistics />
    case 'trening': return <Workout />
    case 'okt': return <SessionForm key={`${a}/${b}`} id={a} kind={b} />
    case 'maling': return <MeasurementForm key={a} id={a} />
    case 'innstillinger': return <Settings />
    default: return <Today />
  }
}

export function App() {
  const route = useRoute()
  const name = route[0] ?? 'i-dag'
  const key = route.join('/')
  useEffect(() => { scrollTo(0, 0) }, [key])
  const tab = PARENT[name] ?? name
  return (
    <>
      <main className={name === 'trening' ? 'full' : undefined}><Screen route={route} /></main>
      <Toast />
      {name !== 'trening' && (
        <nav className="tabs" aria-label="Hovedmeny">
          {TABS.map(([id, label, icon]) => (
            <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </nav>
      )}
    </>
  )
}

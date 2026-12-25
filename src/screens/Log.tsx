import { useState } from 'react'
import { fullDate, num } from '../domain/format'
import { sessionVolumeKg } from '../domain/stats'
import type { Measurement, Session } from '../domain/types'
import { useMeasurements, useSessions } from '../data'
import { go, Header, Segmented } from '../ui/kit'
import { TYPE_NAMES } from '../ui/labels'

function sessionFacts(s: Session): string {
  const kilo = sessionVolumeKg(s)
  return [
    `${num(s.minutes, 0)} min`, s.avgPulse && `puls ${num(s.avgPulse, 0)}`, s.kcal && `${num(s.kcal, 0)} kcal`,
    s.km && `${num(s.km)} km`, s.avgWatts && `${num(s.avgWatts, 0)} watt`, kilo > 0 && `${num(kilo, 0)} kg løftet`,
  ].filter(Boolean).join(' · ')
}
function measureFacts(m: Measurement): string {
  return [
    m.weightKg !== undefined && `${num(m.weightKg)} kg`, m.bodyFatPct !== undefined && `${num(m.bodyFatPct)} % fett`,
    m.restingPulse !== undefined && `hvilepuls ${m.restingPulse}`, m.waistCm !== undefined && `midje ${num(m.waistCm)} cm`,
    m.ftpWatts !== undefined && `FTP ${m.ftpWatts} watt`,
    m.reachCm !== undefined && (m.reachCm < 0 ? `${num(-m.reachCm)} cm til tærne` : `${num(m.reachCm)} cm forbi tærne`),
    m.maxPushUps !== undefined && `${m.maxPushUps} armhevinger ${m.pushUpKind === 'knee' ? 'på knær' : 'på tær'}`,
    m.plankSeconds !== undefined && `planke ${m.plankSeconds} sek`,
  ].filter(Boolean).join(' · ')
}

export function Log() {
  const [show, setShow] = useState<'all' | 'sessions' | 'measurements'>('all')
  const [limit, setLimit] = useState(60)
  const [sessions, measurements] = [useSessions(), useMeasurements()]
  if (!sessions || !measurements) return <Header title="Logg" />
  const rows = [
    ...(show !== 'measurements' ? sessions.map(s => ({ id: s.id, date: s.date, order: s.date + s.time, to: 'okt', title: s.name, sub: s.name === TYPE_NAMES[s.type] ? '' : TYPE_NAMES[s.type], facts: sessionFacts(s) })) : []),
    ...(show !== 'sessions' ? measurements.map(m => ({ id: m.id, date: m.date, order: m.date, to: 'maling', title: 'Måling', sub: '', facts: measureFacts(m) })) : []),
  ].sort((a, b) => b.order.localeCompare(a.order))
  return (
    <>
      <Header title="Logg" />
      <div className="page">
        <div className="quick">
          <button onClick={() => go('okt', 'ny', 'home')}>Ny økt</button>
          <button onClick={() => go('maling', 'ny')}>Ny måling</button>
        </div>
        <Segmented label="Vis" value={show} options={[['all', 'Alt'], ['sessions', 'Økter'], ['measurements', 'Målinger']]} onChange={setShow} />
        {!rows.length && <p className="empty">Her kommer øktene og målingene dine.</p>}
        <ul className="log">
          {rows.slice(0, limit).map(r => (
            <li key={r.to + r.id}>
              <button onClick={() => go(r.to, r.id)}>
                <time>{fullDate(r.date)}</time>
                <strong>{r.title}{r.sub && <small> {r.sub}</small>}</strong>
                <span>{r.facts}</span>
              </button>
            </li>
          ))}
        </ul>
        {rows.length > limit && <button className="wide" onClick={() => setLimit(limit + 60)}>Vis eldre</button>}
      </div>
    </>
  )
}

import { useState, type ReactNode } from 'react'
import { today } from '../domain/dates'
import { fullDate, num, shortDate, signed } from '../domain/format'
import {
  bestSets, exerciseProgress, minutesPerWeek, pulsePerType, pushUpSeries, rangeStart, series, volumeSeries, wattsPerKg,
  type DataPoint, type Range,
} from '../domain/stats'
import type { SessionType } from '../domain/types'
import { useMeasurements, useSessions } from '../data'
import { LineChart, Values } from '../charts/LineChart'
import { WeekBars } from '../charts/WeekBars'
import { go, Header, Segmented } from '../ui/kit'
import { TYPE_NAMES } from '../ui/labels'

function Trend({ title, unit, points, decimals = 1, zero, latest }: {
  title: string; unit: string; points: DataPoint[]; decimals?: number; zero?: boolean; latest?: (v: number) => ReactNode
}) {
  if (!points.length) return null
  const last = points.at(-1)!
  const change = last.value - points[0].value
  return (
    <section className="stat">
      <h3>{title}</h3>
      <p className="now">{latest ? latest(last.value) : <><b>{num(last.value, decimals)}</b> {unit}</>}</p>
      <p className="change">{points.length > 1 ? `${signed(change, decimals)} ${unit} siden ${shortDate(points[0].date)}` : `Målt ${shortDate(last.date)}`}</p>
      <LineChart points={points} unit={unit} label={title} decimals={decimals} zero={zero} />
      <Values rows={points.map(p => [fullDate(p.date), `${num(p.value, decimals)} ${unit}`] as [string, string]).reverse()} />
    </section>
  )
}

export function Statistics() {
  const [range, setRange] = useState<Range>('3m')
  const [chosen, setChosen] = useState('')
  const [pulseType, setPulseType] = useState<SessionType>()
  const [ms, ss] = [useMeasurements(), useSessions()]
  if (!ms || !ss) return <Header title="Statistikk" />
  const d = today()
  const s = (k: Parameters<typeof series>[1]) => series(ms, k, range, d)
  const body = [
    <Trend key="w" title="Vekt" unit="kg" points={s('weightKg')} />,
    <Trend key="m" title="Midje" unit="cm" points={s('waistCm')} />,
    <Trend key="f" title="Kroppsfett" unit="%" points={s('bodyFatPct')} />,
    <Trend key="p" title="Hvilepuls" unit="slag/min" points={s('restingPulse')} decimals={0} />,
  ].filter(t => t.props.points.length)
  const bike = [
    <Trend key="f" title="FTP" unit="watt" points={s('ftpWatts')} decimals={0} />,
    <Trend key="k" title="FTP per kilo" unit="watt/kg" points={wattsPerKg(ms).filter(p => p.date >= rangeStart(range, d))} decimals={2} />,
  ].filter(t => t.props.points.length)
  const tests = [
    <Trend key="r" title="Bevegelighetstest" unit="cm" points={s('reachCm')} zero latest={v => <><b>{num(Math.abs(v))}</b> cm {v < 0 ? 'til tærne' : 'forbi tærne'}</>} />,
    <Trend key="u" title="Armhevinger på tær" unit="reps" points={pushUpSeries(ms, 'full', range, d)} decimals={0} />,
    <Trend key="n" title="Armhevinger på knær" unit="reps" points={pushUpSeries(ms, 'knee', range, d)} decimals={0} />,
    <Trend key="p" title="Planke" unit="sek" points={s('plankSeconds')} decimals={0} />,
  ].filter(t => t.props.points.length)

  const weeks = minutesPerWeek(ss, range, d)
  const trained = weeks.some(w => Object.values(w.minutes).some(Boolean))
  const pulseTypes = (Object.keys(TYPE_NAMES) as SessionType[]).filter(t => pulsePerType(ss, t, range, d).length)
  const pulse = pulseType && pulseTypes.includes(pulseType) ? pulseType : pulseTypes[0]
  const best = bestSets(ss)
  const exerciseId = best.some(b => b.exerciseId === chosen) ? chosen : best[0]?.exerciseId
  const progress = exerciseId ? exerciseProgress(ss, exerciseId, range, d) : []
  const of = (f: (p: (typeof progress)[number]) => number | undefined) => progress.flatMap(p => { const v = f(p); return v ? [{ date: p.date, value: v }] : [] })
  const top = best.find(b => b.exerciseId === exerciseId)
  const nothing = !ms.length && !ss.length

  return (
    <>
      <Header title="Statistikk" />
      <div className="page">
        <Segmented label="Periode" value={range} options={[['4w', '4 uker'], ['3m', '3 mnd'], ['1y', '1 år'], ['all', 'Alt']]} onChange={setRange} />
        {nothing && (
          <div className="empty"><p>Når du har logget en økt eller en måling, ser du utviklingen her.</p>
            <button className="primary" onClick={() => go('maling', 'ny')}>Legg inn første måling</button></div>
        )}
        {!nothing && !trained && !body.length && !bike.length && !tests.length && !progress.length && <p className="empty">Ingenting i denne perioden. Velg en lengre periode over.</p>}
        {trained && (
          <section><h2>Trening</h2>
            <div className="stats">
              <section className="stat"><h3>Minutter per uke</h3>
                <WeekBars weeks={weeks} />
                <Values rows={weeks.map(w => [`Uken fra ${fullDate(w.week)}`, Object.entries(w.minutes).filter(([, n]) => n).map(([t, n]) => `${TYPE_NAMES[t as SessionType]} ${num(n, 0)} min`).join(', ') || '0 min'] as [string, string]).reverse()} />
              </section>
              <Trend title="Kilo løftet per økt" unit="kg" points={volumeSeries(ss, range, d)} decimals={0} />
              {pulse && (
                <div>
                  <Trend title={`Snittpuls, ${TYPE_NAMES[pulse].toLowerCase()}`} unit="slag/min" points={pulsePerType(ss, pulse, range, d)} decimals={0} />
                  {pulseTypes.length > 1 && <Segmented label="Snittpuls for" value={pulse} options={pulseTypes.map(t => [t, TYPE_NAMES[t]])} onChange={setPulseType} />}
                </div>
              )}
            </div>
          </section>
        )}
        {best.length > 0 && (
          <section><h2>Fremgang per øvelse</h2>
            <select className="wide" aria-label="Øvelse" value={exerciseId} onChange={e => setChosen(e.target.value)}>
              {best.map(b => <option key={b.exerciseId} value={b.exerciseId}>{b.name}</option>)}
            </select>
            {top && <p className="lead">Beste sett: <b>{top.reps !== undefined ? `${top.reps} reps` : `${top.seconds} sek`}{top.kg !== undefined && ` med ${num(top.kg)} kg`}</b>, {fullDate(top.date)}</p>}
            {progress.length ? (
              <div className="stats">
                <Trend title="Reps per økt" unit="reps" points={of(p => p.totalReps)} decimals={0} />
                <Trend title="Tid per økt" unit="sek" points={of(p => p.seconds)} decimals={0} />
                <Trend title="Vekt brukt" unit="kg" points={of(p => p.topKg)} />
                <Trend title="Kilo løftet" unit="kg" points={of(p => p.volumeKg)} decimals={0} />
              </div>
            ) : <p className="empty">Ikke gjort i denne perioden.</p>}
          </section>
        )}
        {body.length > 0 && <section><h2>Kropp</h2><div className="stats">{body}</div></section>}
        {bike.length > 0 && <section><h2>Sykkel</h2><div className="stats">{bike}</div></section>}
        {tests.length > 0 && <section><h2>Tester</h2><div className="stats">{tests}</div></section>}
      </div>
    </>
  )
}

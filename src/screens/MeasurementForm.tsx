import { useEffect, useState } from 'react'
import { db, newId } from '../db'
import { today } from '../domain/dates'
import { parseDecimal } from '../domain/input'
import type { Measurement } from '../domain/types'
import { ftpFrom20MinTest, MEASURE_KEYS, validateMeasurement } from '../domain/validate'
import { removeWithUndo } from '../data'
import { Field, go, Header, replace, Segmented, toast, useTexts } from '../ui/kit'

type Key = (typeof MEASURE_KEYS)[number]
const FOCUS: Record<string, string> = { waist: 'kropp', reach: 'bevegelighet', maxTest: 'maks' }

export function MeasurementForm({ id }: { id: string }) {
  const isNew = id === 'ny' || id in FOCUS
  const [start, setStart] = useState<Partial<Measurement> | null | undefined>(isNew ? { date: today() } : undefined)
  useEffect(() => { if (!isNew) void db.measurements.get(id).then(m => setStart(m ?? null)) }, [id, isNew])
  if (start === undefined) return null
  if (start === null) return <Header title="Fant ikke målingen" back={() => go('logg')} />
  return <Form id={isNew ? undefined : id} start={start} focus={FOCUS[id]} />
}

function Form({ id, start, focus }: { id?: string; start: Partial<Measurement>; focus?: string }) {
  const f = useTexts<Key | 'date' | 'test'>({
    ...Object.fromEntries(MEASURE_KEYS.map(k => [k, start[k]])),
    date: start.date, reachCm: start.reachCm === undefined ? undefined : Math.abs(start.reachCm),
  })
  const [short, setShort] = useState((start.reachCm ?? 0) < 0)
  const [kind, setKind] = useState(start.pushUpKind)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const testWatts = parseDecimal(f.get('test'))

  const save = async () => {
    const e: Record<string, string> = {}
    const m: Partial<Measurement> = { id: id ?? newId(), date: f.get('date') }
    for (const k of MEASURE_KEYS) {
      if (!f.get(k).trim()) continue
      const v = parseDecimal(f.get(k))
      if (v === undefined) e[k] = 'Skriv et tall'
      else m[k] = v
    }
    if (short && m.reachCm) m.reachCm = -m.reachCm
    if (m.maxPushUps !== undefined && kind) m.pushUpKind = kind
    const all = { ...validateMeasurement(m), ...e }
    setErrors(all)
    if (Object.keys(all).length) { toast('Sjekk feltene som er merket'); return }
    await db.measurements.put(m as Measurement)
    toast('Målingen er lagret')
    replace('logg')
  }
  const field = (k: Key, label: string, unit?: string, hint?: string) =>
    <Field label={label} unit={unit} value={f.get(k)} onChange={v => f.set(k, v)} error={errors[k]} hint={hint} />

  const body = (
    <section key="kropp"><h2>Kropp</h2>
      <div className="fields">
        {field('weightKg', 'Vekt', 'kg')}
        {field('bodyFatPct', 'Kroppsfett', '%')}
        {field('restingPulse', 'Hvilepuls', 'slag/min')}
        {field('waistCm', 'Midje', 'cm', 'Mål i navlehøyde, etter at du har pustet ut')}
      </div>
    </section>
  )
  const ftp = (
    <section key="ftp"><h2>FTP på sykkel</h2>
      <div className="fields">
        {field('ftpWatts', 'FTP', 'watt')}
        <Field label="Snitt fra 20-minutterstest" unit="watt" value={f.get('test')} onChange={v => f.set('test', v)} />
      </div>
      {testWatts !== undefined && testWatts > 0 &&
        <button type="button" onClick={() => f.set('ftpWatts', String(ftpFrom20MinTest(testWatts)))}>Bruk {ftpFrom20MinTest(testWatts)} watt (95 % av testen)</button>}
    </section>
  )
  const reach = (
    <section key="bevegelighet"><h2>Bevegelighetstest</h2>
      <p className="lead">Sitt med strake bein og strekk deg rolig frem. Mål fra tærne til fingertuppene.</p>
      <Segmented label="Hvor langt nådde du?" value={short ? 'short' : 'past'} options={[['past', 'Forbi tærne'], ['short', 'Mangler til tærne']]} onChange={v => setShort(v === 'short')} />
      <div className="fields">{field('reachCm', 'Avstand', 'cm')}</div>
    </section>
  )
  const max = (
    <section key="maks"><h2>Makstest</h2>
      <p className="lead">Varm opp først. Ta så mange armhevinger du klarer på rad, og hold planken så lenge du kan.</p>
      <Segmented label="Type armhevinger" value={kind} options={[['full', 'På tær'], ['knee', 'På knær']]} onChange={setKind} />
      <div className="fields">
        {field('maxPushUps', 'Armhevinger', 'reps')}
        {field('plankSeconds', 'Planke', 'sek')}
      </div>
    </section>
  )
  const parts = [body, ftp, reach, max].sort((a, b) => Number(b.key === focus) - Number(a.key === focus))

  return (
    <>
      <Header title={id ? 'Endre måling' : 'Ny måling'} sub="Fyll bare inn det du har målt" back={() => go(id ? 'logg' : 'i-dag')} />
      <form className="page" onSubmit={e => { e.preventDefault(); void save() }}>
        <div className="fields"><Field label="Dato" type="date" value={f.get('date')} onChange={v => f.set('date', v)} error={errors.date} /></div>
        {parts}
        <button className="primary wide">Lagre målingen</button>
        {id && <button type="button" className="danger" onClick={() => { void removeWithUndo(db.measurements, start as Measurement, 'Målingen er slettet'); go('logg') }}>Slett målingen</button>}
      </form>
    </>
  )
}

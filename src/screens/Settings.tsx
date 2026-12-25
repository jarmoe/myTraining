import { useEffect, useState } from 'react'
import { setSetting } from '../db'
import { createBackup, parseBackup, restore, type Backup } from '../domain/backup'
import { localDate, today } from '../domain/dates'
import { count, fullDate } from '../domain/format'
import { useSetting } from '../data'
import { isStandalone } from '../ui/device'
import { go, Header, toast } from '../ui/kit'

async function saveBackup() {
  const file = new File([JSON.stringify(await createBackup())], `trening-${today()}.json`, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }) }
    catch (e) {
      if ((e as Error).name === 'AbortError') return
      toast('Kopien ble ikke lagret. Prøv igjen.')
      return
    }
  } else {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }
  await setSetting('lastBackup', today())
  toast('Sikkerhetskopien er laget')
}

export function Settings() {
  const last = useSetting<string>('lastBackup')
  const [found, setFound] = useState<Backup>()
  const [error, setError] = useState('')
  const [safe, setSafe] = useState<boolean>()
  useEffect(() => { void navigator.storage?.persisted?.().then(setSafe) }, [])

  const read = async (file?: File) => {
    setError(''); setFound(undefined)
    if (!file) return
    try { setFound(parseBackup(await file.text())) } catch (e) { setError((e as Error).message) }
  }
  const load = async () => {
    try { await restore(found!); setFound(undefined); toast('Alt er hentet inn'); go('i-dag') }
    catch { setError('Noe gikk galt, og ingenting er endret. Prøv igjen.') }
  }
  return (
    <>
      <Header title="Innstillinger" back={() => go('i-dag')} />
      <div className="page">
        <section>
          <h2>Sikkerhetskopi</h2>
          <p className="lead">Alt du logger ligger bare på denne telefonen. Lagre en kopi i Filer eller iCloud, så har du den hvis telefonen blir borte.</p>
          <p>{last ? `Sist lagret ${fullDate(last)}.` : 'Du har ikke laget noen kopi ennå.'}{safe === false && ' Telefonen kan slette data hvis den går tom for plass.'}</p>
          <button className="primary wide" onClick={() => void saveBackup()}>Lagre sikkerhetskopi</button>
        </section>
        <section>
          <h2>Hent inn en kopi</h2>
          <label className="file">Velg fil<input type="file" accept="application/json,.json" onChange={e => void read(e.target.files?.[0])} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          {found && (
            <div className="panel">
              <p><strong>Kopi fra {fullDate(localDate(new Date(found.savedAt)))}</strong>: {count(found.sessions.length, 'økt', 'økter')}, {count(found.measurements.length, 'måling', 'målinger')} og {count(found.routines.length, 'rutine', 'rutiner')}.</p>
              <p>Dette erstatter alt som ligger i appen nå.</p>
              <div className="actions"><button className="danger" onClick={() => void load()}>Erstatt alt</button><button onClick={() => setFound(undefined)}>Avbryt</button></div>
            </div>
          )}
        </section>
        {!isStandalone() && (
          <section>
            <h2>Legg appen på Hjem-skjermen</h2>
            <ol className="steps">
              <li>Åpne denne siden i Safari på iPhone.</li>
              <li>Trykk på Del-knappen, firkanten med pil opp.</li>
              <li>Velg «Legg til på Hjem-skjerm» og trykk «Legg til».</li>
              <li>Åpne appen fra Hjem-skjermen før du begynner å logge. Det du logger i Safari følger ikke med over.</li>
            </ol>
          </section>
        )}
      </div>
    </>
  )
}

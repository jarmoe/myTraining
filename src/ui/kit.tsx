import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import { inputNum, num } from '../domain/format'

/* Navigation: the address after # holds the screen and its parameters, such as #rutine/abc. */
const listenHash = (cb: () => void) => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb) }
export function useRoute(): string[] {
  const hash = useSyncExternalStore(listenHash, () => location.hash)
  return hash.replace(/^#/, '').split('/').filter(Boolean).map(decodeURIComponent)
}
export const go = (...parts: string[]) => { location.hash = parts.map(encodeURIComponent).join('/') }
export const replace = (...parts: string[]) => location.replace('#' + parts.map(encodeURIComponent).join('/'))

/* A short message at the bottom, with an optional action such as undo. */
interface ToastMsg { id: number; text: string; action?: { label: string; run: () => void }; sticky?: boolean }
let current: ToastMsg | undefined
const toastListeners = new Set<() => void>()
export function toast(text: string, action?: ToastMsg['action'], sticky = false) {
  current = { id: Date.now() + Math.random(), text, action, sticky }
  toastListeners.forEach(f => f())
}
const closeToast = () => { current = undefined; toastListeners.forEach(f => f()) }
export function Toast() {
  const t = useSyncExternalStore(cb => { toastListeners.add(cb); return () => toastListeners.delete(cb) }, () => current)
  useEffect(() => {
    if (!t || t.sticky) return
    const id = setTimeout(closeToast, t.action ? 7000 : 3500)
    return () => clearTimeout(id)
  }, [t])
  return (
    <div className="toast-area" role="status">
      {t && (
        <div className="toast">
          <span>{t.text}</span>
          {t.action && <button onClick={() => { t.action!.run(); closeToast() }}>{t.action.label}</button>}
        </div>
      )}
    </div>
  )
}

const ICONS = {
  today: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  routines: 'M5 6h2M5 12h2M5 18h2M11 6h8M11 12h8M11 18h8',
  exercises: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  log: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  stats: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  back: 'M15 5l-7 7 7 7',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', close: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14',
  play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14',
} as const
export function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg className={`icon icon-${name}`} viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
}
export function IconButton({ name, label, onClick, disabled }: { name: keyof typeof ICONS; label: string; onClick: () => void; disabled?: boolean }) {
  return <button className="icon-button" aria-label={label} title={label} onClick={onClick} disabled={disabled}><Icon name={name} /></button>
}

export function Header({ title, sub, back, children }: { title: string; sub?: string; back?: () => void; children?: ReactNode }) {
  return (
    <header className="header">
      {back && <IconButton name="back" label="Tilbake" onClick={back} />}
      <div className="header-text"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {children}
    </header>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T | undefined; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  )
}

export function Stepper({ label, value, min, max, step = 1, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v / step) * step)))
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <button type="button" aria-label={`Mindre ${label.toLowerCase()}`} disabled={value <= min} onClick={() => set(value - step)}>−</button>
      <output>{num(value)}{unit && <small> {unit}</small>}</output>
      <button type="button" aria-label={`Mer ${label.toLowerCase()}`} disabled={value >= max} onClick={() => set(value + step)}>+</button>
    </div>
  )
}

export function Field({ label, unit, value, onChange, error, type = 'number', hint }: {
  label: string; unit?: string; value: string; onChange: (v: string) => void; error?: string; type?: 'number' | 'date' | 'time' | 'text'; hint?: string
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <input
          id={id} value={value} onChange={e => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error || hint ? id + 'h' : undefined}
          type={type === 'number' ? 'text' : type} inputMode={type === 'number' ? 'decimal' : undefined} autoComplete="off"
        />
        {unit && <span>{unit}</span>}
      </div>
      {(error || hint) && <p id={id + 'h'} className={error ? 'error' : 'hint'}>{error ?? hint}</p>}
    </div>
  )
}

/** Text state for a form of numbers, so that what is typed is never rewritten. */
export function useTexts<K extends string>(start: Partial<Record<K, number | string>>) {
  const [texts, setTexts] = useState(() =>
    Object.fromEntries(Object.entries(start).map(([k, v]) => [k, typeof v === 'number' ? inputNum(v) : v ?? ''])) as Partial<Record<K, string>>)
  return {
    get: (k: K) => texts[k] ?? '',
    set: (k: K, v: string) => setTexts(t => ({ ...t, [k]: v })),
  }
}

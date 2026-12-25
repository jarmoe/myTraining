import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { daysBetween } from '../domain/dates'
import { fullDate, num, shortDate } from '../domain/format'
import type { DataPoint } from '../domain/stats'

export function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Round steps that cover the values: 1, 2 or 5 times a power of ten. */
export function ticks(min: number, max: number, count = 3): number[] {
  if (min === max) { const pad = Math.abs(min) * 0.02 || 1; min -= pad; max += pad }
  const raw = (max - min) / count
  const p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map(m => m * p).find(s => s >= raw)!
  const from = Math.floor(min / step)
  const to = Math.ceil(max / step)
  return Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)))
}

export function LineChart({ points, unit, label, decimals = 1, zero }: { points: DataPoint[]; unit: string; label: string; decimals?: number; zero?: boolean }) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState<number>()
  const h = 170
  const m = { l: 42, r: 16, t: 14, b: 24 }
  const values = points.map(p => p.value)
  const ys = ticks(Math.min(...values, ...(zero ? [0] : [])), Math.max(...values, ...(zero ? [0] : [])))
  const [lo, hi] = [ys[0], ys.at(-1)!]
  const span = Math.max(1, daysBetween(points[0].date, points.at(-1)!.date))
  const single = points.length === 1 || points[0].date === points.at(-1)!.date
  const x = (d: string) => single ? (m.l + width - m.r) / 2 : m.l + (daysBetween(points[0].date, d) / span) * (width - m.l - m.r)
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * (h - m.t - m.b)
  const pos = points.map(p => [x(p.date), y(p.value)] as const)
  const shown = active !== undefined && active < points.length ? active : undefined
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    setActive(pos.reduce((b, p, i) => (Math.abs(p[0] - px) < Math.abs(pos[b][0] - px) ? i : b), 0))
  }
  const dots = points.length <= 25
  return (
    <div className="chart" ref={ref}>
      {width > 0 && (
        <svg width={width} height={h} role="img" aria-label={`${label}, ${points.length} målinger`} onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setActive(undefined)}>
          {ys.map(v => (
            <g key={v}>
              <line className={zero && v === 0 ? 'axis strong' : 'axis'} x1={m.l} x2={width - m.r} y1={y(v)} y2={y(v)} />
              <text x={m.l - 8} y={y(v) + 4} textAnchor="end">{num(v, 2)}</text>
            </g>
          ))}
          <text x={single ? pos[0][0] : m.l} y={h - 5} textAnchor={single ? 'middle' : 'start'}>{shortDate(points[0].date)}</text>
          {!single && <text x={width - m.r} y={h - 5} textAnchor="end">{shortDate(points.at(-1)!.date)}</text>}
          {pos.length > 1 && <path className="line" d={'M' + pos.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')} />}
          {pos.map((p, i) => (dots || i === pos.length - 1 || i === shown) && <circle key={i} className="dot" cx={p[0]} cy={p[1]} r={i === shown ? 6 : 4} />)}
          {shown !== undefined && <line className="cursor" x1={pos[shown][0]} x2={pos[shown][0]} y1={m.t} y2={h - m.b} />}
        </svg>
      )}
      {shown !== undefined && (
        <div className="tip" style={{ left: Math.min(Math.max(pos[shown][0], 70), width - 70) }}>
          <b>{num(points[shown].value, decimals)} {unit}</b> {fullDate(points[shown].date)}
        </div>
      )}
    </div>
  )
}

export function Values({ rows }: { rows: [string, string][] }) {
  return (
    <details className="values"><summary>Vis alle tall</summary>
      <table><tbody>{rows.map(([a, b], i) => <tr key={i}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody></table>
    </details>
  )
}

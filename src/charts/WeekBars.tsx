import { useState, type PointerEvent } from 'react'
import { num, shortDate } from '../domain/format'
import type { WeekMinutes } from '../domain/stats'
import type { SessionType } from '../domain/types'
import { TYPE_NAMES } from '../ui/labels'
import { ticks, useWidth } from './LineChart'

const ORDER: SessionType[] = ['home', 'spinning', 'commute', 'other']
const sum = (w: WeekMinutes) => ORDER.reduce((n, t) => n + w.minutes[t], 0)

export function WeekBars({ weeks }: { weeks: WeekMinutes[] }) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState<number>()
  const h = 190
  const m = { l: 42, r: 8, t: 12, b: 24 }
  const ys = ticks(0, Math.max(30, ...weeks.map(sum)))
  const y = (v: number) => m.t + (1 - v / ys.at(-1)!) * (h - m.t - m.b)
  const slot = Math.max(1, (width - m.l - m.r) / weeks.length)
  const bar = Math.min(28, Math.max(1.5, slot - (slot > 6 ? 3 : 0.5)))
  const used = ORDER.filter(t => weeks.some(w => w.minutes[t] > 0))
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - m.l
    setActive(Math.min(weeks.length - 1, Math.max(0, Math.floor(px / slot))))
  }
  const w = active === undefined ? undefined : weeks[active]
  return (
    <div className="chart" ref={ref}>
      <ul className="legend">{used.map(t => <li key={t}><i className={`t-${t}`} />{TYPE_NAMES[t]}</li>)}</ul>
      {width > 0 && (
        <svg width={width} height={h} role="img" aria-label="Minutter per uke" onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setActive(undefined)}>
          {ys.map(v => <g key={v}><line className="axis" x1={m.l} x2={width - m.r} y1={y(v)} y2={y(v)} /><text x={m.l - 8} y={y(v) + 4} textAnchor="end">{num(v, 0)}</text></g>)}
          {weeks.map((week, i) => {
            let base = 0
            return ORDER.map(t => {
              const v = week.minutes[t]
              if (!v) return null
              const [y1, y0] = [y(base + v), y(base)]
              const gap = base > 0 && y0 - y1 > 3 ? 2 : 0
              base += v
              return <rect key={week.week + t} className={`t-${t}`} x={m.l + i * slot + (slot - bar) / 2} width={bar} y={y1} height={Math.max(1, y0 - y1 - gap)} rx={bar > 8 ? 2 : 0} />
            })
          })}
          <text x={m.l} y={h - 5}>{shortDate(weeks[0].week)}</text>
          {weeks.length > 1 && <text x={width - m.r} y={h - 5} textAnchor="end">{shortDate(weeks.at(-1)!.week)}</text>}
        </svg>
      )}
      {w && active !== undefined && (
        <div className="tip" style={{ left: Math.min(Math.max(m.l + (active + 0.5) * slot, 90), width - 90) }}>
          <b>{num(sum(w), 0)} min</b> uken fra {shortDate(w.week)}
          {ORDER.filter(t => w.minutes[t]).map(t => <span key={t}><i className={`t-${t}`} />{TYPE_NAMES[t]} {w.minutes[t]}</span>)}
        </div>
      )}
    </div>
  )
}

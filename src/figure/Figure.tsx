import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Exercise, Point, Pose } from '../domain/exercises'
import { anchors, FOREARM, poseAt, SHIN, solveJoint, THIGH, UPPER_ARM } from './solve'

const motionQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)')
export function useReducedMotion() {
  return useSyncExternalStore(
    cb => { const q = motionQuery(); q.addEventListener('change', cb); return () => q.removeEventListener('change', cb) },
    () => motionQuery().matches,
  )
}

const path = (...pts: Point[]) => 'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')

function Kettlebell({ at, elbow, hold }: { at: Point; elbow: Point; hold: 'hang' | 'along' | 'rack' }) {
  // Degrees clockwise from hanging straight down.
  const along = (Math.atan2(at[1] - elbow[1], at[0] - elbow[0]) * 180) / Math.PI - 90
  const turn = hold === 'hang' ? 0 : hold === 'along' ? along : 62
  return (
    <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${turn.toFixed(1)})`}>
      <path className="fig-handle" d="M-4.5 8 L-5.5 1 Q-5 -2.5 0 -2.5 Q5 -2.5 5.5 1 L4.5 8" />
      <circle className="fig-iron" cy="13.5" r="8.5" />
    </g>
  )
}
function Dumbbell({ at }: { at: Point }) {
  return (
    <g className="fig-iron" transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`}>
      <rect x="-9" y="-1.5" width="18" height="3" />
      <rect x="-11" y="-5.5" width="5" height="11" rx="1.5" />
      <rect x="6" y="-5.5" width="5" height="11" rx="1.5" />
    </g>
  )
}

function Body({ ex, pose }: { ex: Exercise; pose: Pose }) {
  const front = ex.view === 'front'
  const a = anchors(pose, ex.view)
  const knees = front ? ([1, -1] as const) : ([-1, -1] as const)
  const elbows = ex.elbows ?? (front ? ([1, -1] as const) : ([1, 1] as const))
  const arms = ([0, 1] as const).map(i => solveJoint(a.shoulders[i], pose.hands[i], UPPER_ARM, FOREARM, elbows[i]))
  const legs = ([0, 1] as const).map(i => solveJoint(a.hips[i], pose.feet[i], THIGH, SHIN, knees[i]))

  const foot = (i: 0 | 1): Point => {
    const e = legs[i].end
    if (front) return [e[0] + (i === 0 ? -5 : 5), e[1] + 2]
    const r = ((pose.footAngle?.[i] ?? 0) * Math.PI) / 180
    return [e[0] + Math.cos(r) * 10, e[1] + Math.sin(r) * 10]
  }
  const leg = (i: 0 | 1) => <path key={`l${i}`} className={!front && i === 1 ? 'fig-limb far' : 'fig-limb'} d={path(a.hips[i], legs[i].joint, legs[i].end, foot(i))} />
  const arm = (i: 0 | 1) => <path key={`a${i}`} className={!front && i === 1 ? 'fig-arm far' : 'fig-arm'} d={path(a.shoulders[i], arms[i].joint, arms[i].end)} />
  const prop = (i: 0 | 1) => {
    if (!ex.prop?.hands.includes(i)) return null
    return ex.prop.kind === 'kettlebell'
      ? <Kettlebell key={`p${i}`} at={arms[i].end} elbow={arms[i].joint} hold={ex.prop.hold} />
      : <Dumbbell key={`p${i}`} at={arms[i].end} />
  }

  const [hx, hy] = pose.hip
  const [cx, cy] = a.chest
  const len = Math.hypot(cx - hx, cy - hy)
  const bulge = (pose.spine ?? 0) * 1.6
  const mid: Point = [(hx + cx) / 2 + ((cy - hy) / len) * bulge, (hy + cy) / 2 - ((cx - hx) / len) * bulge]
  const spine = `M${hx.toFixed(1)} ${hy.toFixed(1)}Q${mid[0].toFixed(1)} ${mid[1].toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`
  const trunk = front
    ? <path className="fig-trunk-front" d={path(a.shoulders[0], a.shoulders[1], a.hips[1], a.hips[0]) + 'Z'} />
    : <path className="fig-trunk" d={spine} />

  return (
    <>
      {!front && [prop(1), arm(1), leg(1)]}
      {front && [leg(0), leg(1)]}
      <path className="fig-neck" d={path(a.chest, a.head)} />
      {trunk}
      <circle className="fig-head" cx={a.head[0].toFixed(1)} cy={a.head[1].toFixed(1)} r="9" />
      {!front && [leg(0), prop(0), arm(0)]}
      {front && [arm(0), arm(1), prop(0), prop(1)]}
    </>
  )
}

function Stage({ ex, pose, label }: { ex: Exercise; pose: Pose; label?: string }) {
  return (
    <svg className="figure" viewBox="0 -26 200 176" role="img" aria-label={label ?? ex.name}>
      <line className="fig-floor" x1="8" x2="192" y1="142.5" y2="142.5" />
      <Body ex={ex} pose={pose} />
    </svg>
  )
}

/** The pose that shows best what the exercise is: the last one, or the second in a cycle. */
export function StillFigure({ exercise }: { exercise: Exercise }) {
  const i = exercise.loop === 'cycle' ? 1 : exercise.poses.length - 1
  return <Stage ex={exercise} pose={exercise.poses[i]} />
}

export function Figure({ exercise, playing }: { exercise: Exercise; playing: boolean }) {
  const reduced = useReducedMotion()
  const [t, setT] = useState(0)
  const elapsed = useRef(0)
  useEffect(() => { elapsed.current = 0; setT(0) }, [exercise])
  useEffect(() => {
    if (!playing || reduced) return
    let last = performance.now()
    let id = requestAnimationFrame(function tick(now) {
      elapsed.current += Math.min(0.1, Math.max(0, now - last) / 1000)
      last = now
      setT(elapsed.current)
      id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [playing, reduced, exercise])

  if (reduced) {
    const end = exercise.loop === 'cycle' ? 1 : exercise.poses.length - 1
    return (
      <div className="figure-pair">
        <Stage ex={exercise} pose={exercise.poses[0]} label={`${exercise.name}, start`} />
        <Stage ex={exercise} pose={exercise.poses[end]} label={`${exercise.name}, slutt`} />
      </div>
    )
  }
  return <Stage ex={exercise} pose={poseAt(exercise, t)} />
}

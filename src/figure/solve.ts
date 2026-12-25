import type { Exercise, Point, Pose } from '../domain/exercises'

export const THIGH = 30
export const SHIN = 30
export const TORSO = 40
export const UPPER_ARM = 20
export const FOREARM = 20
const HEAD = 15

/** Two-bone inverse kinematics: where the middle joint goes when the limb reaches for a target. */
export function solveJoint(root: Point, target: Point, a: number, b: number, bend: 1 | -1): { joint: Point; end: Point } {
  let dx = target[0] - root[0]
  let dy = target[1] - root[1]
  const raw = Math.hypot(dx, dy)
  if (raw < 1e-6) { dx = 0; dy = 1 } else { dx /= raw; dy /= raw }
  const d = Math.min(Math.max(raw, Math.abs(a - b) + 0.01), a + b - 0.001)
  const along = (a * a - b * b + d * d) / (2 * d)
  const out = Math.sqrt(Math.max(0, a * a - along * along)) * bend
  return {
    joint: [root[0] + dx * along - dy * out, root[1] + dy * along + dx * out],
    end: [root[0] + dx * d, root[1] + dy * d],
  }
}

const dir = (deg: number): Point => [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)]

/** Hip, shoulder and head points of a pose. From the front, each side has its own hip and shoulder. */
export function anchors(p: Pose, view: Exercise['view']) {
  const [ux, uy] = dir(p.torso)
  const chest: Point = [p.hip[0] + ux * TORSO, p.hip[1] + uy * TORSO]
  const [hx, hy] = dir(p.torso + (p.neck ?? 0))
  const spread = (c: Point, w: number): [Point, Point] =>
    view === 'front' ? [[c[0] + uy * w, c[1] - ux * w], [c[0] - uy * w, c[1] + ux * w]] : [c, c]
  return {
    chest,
    head: [chest[0] + hx * HEAD, chest[1] + hy * HEAD] as Point,
    shoulders: spread(chest, 12),
    hips: spread(p.hip, 7),
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixPoint = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)]

export function poseAt(ex: Exercise, seconds: number): Pose {
  const n = ex.poses.length
  const order = ex.loop === 'cycle'
    ? ex.poses.map((_, i) => i)
    : [...ex.poses.keys(), ...[...ex.poses.keys()].slice(1, -1).reverse()]
  const pos = (Math.max(0, seconds) / ex.secondsPerPose) % order.length
  const i = Math.floor(pos)
  const a = ex.poses[order[i]]
  const b = ex.poses[order[(i + 1) % order.length]]
  // With only two ends each move eases in and out. Mid poses are passed at speed.
  const f = pos - i
  const stopA = ex.loop === 'cycle' || order[i] === 0 || order[i] === n - 1
  const next = order[(i + 1) % order.length]
  const stopB = ex.loop === 'cycle' || next === 0 || next === n - 1
  const t = stopA && stopB ? f * f * (3 - 2 * f) : stopA ? f * f : stopB ? 1 - (1 - f) * (1 - f) : f
  const foot = (p: Pose, k: 0 | 1) => p.footAngle?.[k] ?? 0
  return {
    hip: mixPoint(a.hip, b.hip, t),
    torso: mix(a.torso, b.torso, t),
    hands: [mixPoint(a.hands[0], b.hands[0], t), mixPoint(a.hands[1], b.hands[1], t)],
    feet: [mixPoint(a.feet[0], b.feet[0], t), mixPoint(a.feet[1], b.feet[1], t)],
    spine: mix(a.spine ?? 0, b.spine ?? 0, t),
    neck: mix(a.neck ?? 0, b.neck ?? 0, t),
    footAngle: [mix(foot(a, 0), foot(b, 0), t), mix(foot(a, 1), foot(b, 1), t)],
  }
}

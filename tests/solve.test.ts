import { expect, test } from 'vitest'
import { EXERCISES } from '../src/domain/exercises'
import { anchors, FOREARM, poseAt, SHIN, solveJoint, THIGH, UPPER_ARM } from '../src/figure/solve'
import type { Point } from '../src/domain/exercises'

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

test('both segments keep their length', () => {
  const { joint, end } = solveJoint([0, 0], [20, 30], 30, 30, 1)
  expect(dist([0, 0], joint)).toBeCloseTo(30, 2)
  expect(dist(joint, end)).toBeCloseTo(30, 2)
  expect(end[0]).toBeCloseTo(20, 2)
  expect(end[1]).toBeCloseTo(30, 2)
})
test('a target out of reach is clamped on the line towards it', () => {
  const { joint, end } = solveJoint([0, 0], [100, 0], 20, 20, 1)
  expect(end[0]).toBeCloseTo(40, 1)
  expect(end[1]).toBeCloseTo(0, 1)
  expect(dist([0, 0], joint)).toBeCloseTo(20, 2)
})
test('the bend sign picks the side', () => {
  expect(solveJoint([0, 0], [0, 40], 30, 30, -1).joint[0]).toBeGreaterThan(0)
  expect(solveJoint([0, 0], [0, 40], 30, 30, 1).joint[0]).toBeLessThan(0)
})
test.each(EXERCISES.map(e => [e.id, e] as const))('%s: starts at the first pose and every pose is possible', (_, ex) => {
  const p0 = poseAt(ex, 0)
  expect(p0.hip).toEqual(ex.poses[0].hip)
  for (const p of ex.poses) {
    const a = anchors(p, ex.view)
    for (const i of [0, 1] as const) {
      expect(dist(a.hips[i], p.feet[i]), `foot ${i} in ${JSON.stringify(p)}`).toBeLessThanOrEqual(THIGH + SHIN + 1)
      expect(dist(a.shoulders[i], p.hands[i]), `hand ${i} in ${JSON.stringify(p)}`).toBeLessThanOrEqual(UPPER_ARM + FOREARM + 1)
      expect(p.feet[i][1]).toBeLessThanOrEqual(140)
      expect(p.hands[i][1]).toBeLessThanOrEqual(140)
      const [elbows, knees] = [ex.elbows ?? (ex.view === 'front' ? [1, -1] : [1, 1]), ex.view === 'front' ? [1, -1] : [-1, -1]]
      expect(solveJoint(a.hips[i], p.feet[i], THIGH, SHIN, knees[i] as 1).joint[1], 'knee under the floor').toBeLessThanOrEqual(140)
      expect(solveJoint(a.shoulders[i], p.hands[i], UPPER_ARM, FOREARM, elbows[i] as 1).joint[1], 'elbow under the floor').toBeLessThanOrEqual(140)
    }
  }
})
test('there-and-back loops return to the start', () => {
  const ex = EXERCISES.find(e => e.loop === 'there-and-back')!
  const period = 2 * (ex.poses.length - 1) * ex.secondsPerPose
  expect(poseAt(ex, period).hip[1]).toBeCloseTo(ex.poses[0].hip[1], 5)
})

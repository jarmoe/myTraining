import { expect, test } from 'vitest'
import { addDays, daysBetween, localDate, weekStart, weekday } from '../src/domain/dates'

test('local date does not shift around midnight', () => {
  expect(localDate(new Date(2026, 11, 25, 0, 30))).toBe('2026-12-25')
  expect(localDate(new Date(2026, 11, 25, 23, 30))).toBe('2026-12-25')
})
test('weeks start on Monday', () => {
  expect(weekStart('2026-12-25')).toBe('2026-12-21')
  expect(weekStart('2026-12-27')).toBe('2026-12-21')
  expect(weekStart('2026-12-21')).toBe('2026-12-21')
  expect(weekday('2026-12-27')).toBe(6)
})
test('day arithmetic survives summer time changes', () => {
  expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
  expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
})

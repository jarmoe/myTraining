import { expect, test } from 'vitest'
import { parseDecimal } from '../src/domain/input'

test('accepts comma and point', () => {
  expect(parseDecimal('82,4')).toBe(82.4)
  expect(parseDecimal('82.4')).toBe(82.4)
  expect(parseDecimal(' 16 ')).toBe(16)
})
test('empty and nonsense are undefined', () => {
  expect(parseDecimal('')).toBeUndefined()
  expect(parseDecimal('abc')).toBeUndefined()
  expect(parseDecimal('8,2,4')).toBeUndefined()
  expect(parseDecimal('12abc')).toBeUndefined()
})

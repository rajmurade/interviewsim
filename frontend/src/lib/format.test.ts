import { describe, expect, it } from 'vitest'
import { formatClock, levelTag } from './format'

describe('levelTag', () => {
  it('maps stored levels to display tags', () => {
    expect(levelTag('beginner')).toBe('L3')
    expect(levelTag('intermediate')).toBe('L5')
    expect(levelTag('advanced')).toBe('L7')
  })

  it('leaves unknown values unchanged', () => {
    expect(levelTag('principal')).toBe('principal')
  })
})

describe('formatClock', () => {
  it('formats elapsed and total times as mm:ss', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(65)).toBe('01:05')
    expect(formatClock(600)).toBe('10:00')
    expect(formatClock(3661)).toBe('61:01')
    expect(formatClock(-5)).toBe('00:00')
    expect(formatClock(Number.NaN)).toBe('00:00')
  })
})

import { describe, expect, it } from 'vitest'
import { scoreStatus, toPercent } from './score'

describe('toPercent', () => {
  it('converts a 0–10 score to a clamped whole percentage', () => {
    expect(toPercent(8.5)).toBe(85)
    expect(toPercent(10)).toBe(100)
    expect(toPercent(-2)).toBe(0)
    expect(toPercent(Number.NaN)).toBe(0)
  })
})

describe('scoreStatus', () => {
  it('bands percentages for display', () => {
    expect(scoreStatus(100)).toBe('excellent')
    expect(scoreStatus(92)).toBe('excellent')
    expect(scoreStatus(90)).toBe('excellent')
    expect(scoreStatus(89)).toBe('pass')
    expect(scoreStatus(85)).toBe('pass')
    expect(scoreStatus(84)).toBe('review')
    expect(scoreStatus(70)).toBe('review')
    expect(scoreStatus(69)).toBe('needs-work')
    expect(scoreStatus(0)).toBe('needs-work')
  })
})

import { describe, expect, it } from 'vitest'
import { avatarStateFor } from './state'

const base = { completed: false, pending: false, listening: false, speaking: false }

describe('avatarStateFor', () => {
  it.each([
    ['waiting', { ...base, completed: true, pending: true, speaking: true }],
    ['thinking', { ...base, pending: true, listening: true }],
    ['speaking', { ...base, speaking: true, listening: true }],
    ['listening', { ...base, listening: true, greeting: true }],
    ['greeting', { ...base, greeting: true }],
    ['idle', base],
  ])('returns %s', (expected, input) => {
    expect(avatarStateFor(input)).toBe(expected)
  })

  it('falls back to idle when greeting is omitted', () => {
    expect(avatarStateFor(base)).toBe('idle')
  })
})

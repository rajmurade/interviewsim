import { afterEach, describe, expect, it, vi } from 'vitest'
import { isSpeechInputSupported, start } from './speechInput'

interface FakeRecognition {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  onresult: (() => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  abort: ReturnType<typeof vi.fn>
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('speechInput', () => {
  it('uses webkitSpeechRecognition when SpeechRecognition is missing', () => {
    const instances: FakeRecognition[] = []

    class WebkitRecognition implements FakeRecognition {
      continuous = false
      interimResults = false
      lang = ''
      maxAlternatives = 0
      onresult = null
      onerror = null
      onend = null
      start = vi.fn()
      stop = vi.fn()
      abort = vi.fn()
      constructor() {
        instances.push(this)
      }
    }

    vi.stubGlobal('SpeechRecognition', undefined)
    vi.stubGlobal('webkitSpeechRecognition', WebkitRecognition)

    expect(isSpeechInputSupported()).toBe(true)

    const handle = start({})
    expect(instances).toHaveLength(1)
    expect(instances[0].start).toHaveBeenCalledTimes(1)

    handle.stop()
    expect(instances[0].stop).toHaveBeenCalledTimes(1)
  })
})

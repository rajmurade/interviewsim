import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancel, isSpeechSupported, speak } from './speech'

const VOICE = { lang: 'en-US', name: 'Test voice' } as SpeechSynthesisVoice

interface Stub {
  utterances: SpeechSynthesisUtterance[]
  cancel: ReturnType<typeof vi.fn>
}

function stubSpeechSynthesis(): Stub {
  const utterances: SpeechSynthesisUtterance[] = []
  const stub = {
    utterances,
    cancel: vi.fn(),
    synth: {
      getVoices: () => [VOICE],
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      speak: (utterance: SpeechSynthesisUtterance) => {
        utterances.push(utterance)
        // Like the browser: cancel() ends the active utterance with an error event.
        const active = utterance
        stub.cancel.mockImplementation(() => {
          active.onerror?.({ error: 'canceled' } as SpeechSynthesisErrorEvent)
        })
      },
      cancel: () => undefined,
    },
  }

  class FakeUtterance {
    text: string
    rate = 1
    voice: SpeechSynthesisVoice | null = null
    onend: (() => void) | null = null
    onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
    constructor(text: string) {
      this.text = text
    }
  }

  stub.synth.cancel = () => stub.cancel()
  vi.stubGlobal('speechSynthesis', stub.synth)
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  return stub
}

afterEach(() => {
  cancel()
  vi.unstubAllGlobals()
})

describe('speech', () => {
  it('reports unsupported when the browser has no speech synthesis', async () => {
    vi.stubGlobal('speechSynthesis', undefined)
    expect(isSpeechSupported()).toBe(false)
    await expect(speak('Hello')).resolves.toBe('unsupported')
  })

  it('speaks the given text with an English voice', async () => {
    const stub = stubSpeechSynthesis()
    const result = speak('What is a Python decorator?')

    await vi.waitFor(() => expect(stub.utterances).toHaveLength(1))
    expect(stub.utterances[0].text).toBe('What is a Python decorator?')
    expect(stub.utterances[0].voice).toBe(VOICE)
    expect(stub.utterances[0].rate).toBeCloseTo(0.95)

    stub.utterances[0].onend?.({} as SpeechSynthesisEvent)
    await expect(result).resolves.toBe('spoken')
  })

  it('cancel ends the active utterance and reports cancelled', async () => {
    const stub = stubSpeechSynthesis()
    const result = speak('Tell me about lists.')
    await vi.waitFor(() => expect(stub.utterances).toHaveLength(1))

    cancel()

    await expect(result).resolves.toBe('cancelled')
  })

  it('a second question replaces the first instead of overlapping', async () => {
    const stub = stubSpeechSynthesis()
    const first = speak('Question one')
    await vi.waitFor(() => expect(stub.utterances).toHaveLength(1))
    const second = speak('Question two')

    await expect(first).resolves.toBe('cancelled')
    await vi.waitFor(() => expect(stub.utterances).toHaveLength(2))
    expect(stub.utterances[1].text).toBe('Question two')

    stub.utterances[1].onend?.({} as SpeechSynthesisEvent)
    await expect(second).resolves.toBe('spoken')
  })
})

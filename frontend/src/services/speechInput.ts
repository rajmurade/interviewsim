/**
 * Browser speech-to-text wrapper around the Web Speech API. It only forwards
 * recognition events; the page owns the textarea value.
 */

interface SpeechResultAlternative {
  transcript: string
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean
  readonly length: number
  readonly 0: SpeechResultAlternative
}

interface SpeechRecognitionResultEvent {
  readonly resultIndex: number
  readonly results: {
    readonly length: number
    readonly [index: number]: SpeechRecognitionResult
  }
}

interface SpeechRecognitionErrorEvent {
  readonly error: string
}

interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike
}

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

export interface SpeechInputHandlers {
  /** A partial transcript that is still changing. */
  onInterim?: (text: string) => void
  /** One finished phrase; the caller appends it in order. */
  onFinal?: (text: string) => void
  onError?: (message: string) => void
  /** Fired once when recognition stops for any reason. */
  onEnd?: () => void
  lang?: string
}

export interface SpeechInputHandle {
  stop: () => void
  abort: () => void
}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed':
    'Microphone access was blocked. Allow it in your browser, or type your answer.',
  'service-not-allowed':
    'Microphone access was blocked. Allow it in your browser, or type your answer.',
  'no-speech': 'I did not hear anything. Try again.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs a network connection.',
}

function recognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const speechWindow = window as SpeechWindow
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

export function isSpeechInputSupported(): boolean {
  return recognitionConstructor() !== null
}

export function start(handlers: SpeechInputHandlers): SpeechInputHandle {
  const Constructor = recognitionConstructor()
  if (Constructor === null) {
    throw new Error('Speech recognition is not supported in this browser.')
  }

  const recognition = new Constructor()
  recognition.continuous = true
  recognition.interimResults = true
  recognition.maxAlternatives = 1
  recognition.lang = handlers.lang || navigator.language || 'en-US'

  let ended = false
  const finish = () => {
    if (ended) return
    ended = true
    handlers.onEnd?.()
  }

  recognition.onresult = (event) => {
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index]
      const transcript = result[0]?.transcript ?? ''
      if (!transcript) continue
      if (result.isFinal) handlers.onFinal?.(transcript)
      else handlers.onInterim?.(transcript)
    }
  }

  recognition.onerror = (event) => {
    // "aborted" is the user stopping the mic, not a failure.
    const message =
      event.error === 'aborted'
        ? null
        : (ERROR_MESSAGES[event.error] ?? 'Speech recognition stopped unexpectedly.')
    if (message) handlers.onError?.(message)
    finish()
  }

  recognition.onend = finish
  recognition.start()

  return {
    stop: () => recognition.stop(),
    abort: () => recognition.abort(),
  }
}

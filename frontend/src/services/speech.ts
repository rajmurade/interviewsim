/**
 * Browser text-to-speech wrapper. One utterance at a time: starting a new one
 * cancels whatever is playing, and every screen change cancels.
 */

export type SpeakResult = 'spoken' | 'unsupported' | 'blocked' | 'cancelled' | 'error'

function synthesis(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  if (typeof window.SpeechSynthesisUtterance !== 'function') return null
  return window.speechSynthesis
}

export function isSpeechSupported(): boolean {
  return synthesis() !== null
}

let token = 0

export function cancel(): void {
  token += 1
  synthesis()?.cancel()
}

function loadVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const available = synth.getVoices()
  if (available.length > 0) return Promise.resolve(available)

  // Chrome fills the voice list asynchronously; wait for it, but never forever.
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer)
      synth.removeEventListener('voiceschanged', done)
      resolve(synth.getVoices())
    }
    const timer = setTimeout(done, 1500)
    synth.addEventListener('voiceschanged', done)
  })
}

function firstEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  return voices.find((voice) => voice.lang?.toLowerCase().startsWith('en')) ?? voices[0] ?? null
}

export async function speak(text: string): Promise<SpeakResult> {
  const synth = synthesis()
  if (!synth) return 'unsupported'
  if (!text.trim()) return 'spoken'

  token += 1
  const mine = token
  synth.cancel()

  const voices = await loadVoices(synth)
  if (mine !== token) return 'cancelled'

  return new Promise<SpeakResult>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.95
    const voice = firstEnglishVoice(voices)
    if (voice) utterance.voice = voice
    utterance.onend = () => resolve('spoken')
    utterance.onerror = (event) => {
      const reason = (event as SpeechSynthesisErrorEvent).error
      if (reason === 'not-allowed') resolve('blocked')
      else if (reason === 'interrupted' || reason === 'canceled') resolve('cancelled')
      else resolve('error')
    }
    synth.speak(utterance)
  })
}

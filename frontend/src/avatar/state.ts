export type AvatarState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'greeting'
  | 'waiting'

export interface AvatarStateInput {
  /** The interview is over; the avatar stands by. */
  completed: boolean
  /** A request is in flight. */
  pending: boolean
  /** The answer textarea has focus. */
  listening: boolean
  /** Text-to-speech is playing the question. */
  speaking: boolean
  /** Opening beat of a fresh interview, cleared by the page after a moment. */
  greeting?: boolean
}

/** One place that decides what the interviewer is doing, so the UI and the 3D scene agree. */
export function avatarStateFor({
  completed,
  pending,
  listening,
  speaking,
  greeting = false,
}: AvatarStateInput): AvatarState {
  if (completed) return 'waiting'
  if (pending) return 'thinking'
  if (speaking) return 'speaking'
  if (listening) return 'listening'
  if (greeting) return 'greeting'
  return 'idle'
}

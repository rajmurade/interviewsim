export const MUTE_KEY = 'interviewsim.muted'

/** True when the stored preference silences the interviewer. */
export function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true'
  } catch {
    return false
  }
}

export function writeMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, String(muted))
  } catch {
    // Storage can be unavailable in private modes; the in-memory state still works.
  }
}

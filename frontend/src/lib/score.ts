/** Convert a 0–10 rubric score to a whole percentage clamped to 0–100. */
export function toPercent(score0to10: number): number {
  if (!Number.isFinite(score0to10)) return 0
  return Math.round(Math.min(10, Math.max(0, score0to10)) * 10)
}

export type ScoreStatus = 'excellent' | 'pass' | 'review' | 'needs-work'

/** Display-only band for a 0–100 percentage. */
export function scoreStatus(percent: number): ScoreStatus {
  if (percent >= 90) return 'excellent'
  if (percent >= 85) return 'pass'
  if (percent >= 70) return 'review'
  return 'needs-work'
}

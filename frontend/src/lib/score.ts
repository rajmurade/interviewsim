/** Convert a 0–10 rubric score to a whole percentage clamped to 0–100. */
export function toPercent(score0to10: number): number {
  if (!Number.isFinite(score0to10)) return 0
  return Math.round(Math.min(10, Math.max(0, score0to10)) * 10)
}

export interface RadarPoint {
  x: number
  y: number
}

export const RADAR_LABELS = [
  'Technical Knowledge',
  'Problem Solving',
  'Communication',
  'Conceptual Understanding',
  'Completeness',
  'Practical Application',
] as const

/** Point on axis `index` at `fraction` (0–1) of the radius, starting at 12 o'clock. */
export function radarPoint(
  index: number,
  count: number,
  fraction: number,
  radius: number,
  center: number,
): RadarPoint {
  const safeCount = Math.max(1, count)
  const safeFraction = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0
  const angle = (Math.PI * 2 * index) / safeCount - Math.PI / 2
  const distance = radius * safeFraction
  return {
    x: center + Math.cos(angle) * distance,
    y: center + Math.sin(angle) * distance,
  }
}

/** Polygon vertices for 0–100 percentages; missing values sit at the centre. */
export function radarPolygon(
  values: readonly (number | null)[],
  radius: number,
  center: number,
): RadarPoint[] {
  return values.map((value, index) =>
    radarPoint(
      index,
      values.length,
      value !== null && Number.isFinite(value) ? value / 100 : 0,
      radius,
      center,
    ),
  )
}

export function pointsAttribute(points: readonly RadarPoint[]): string {
  return points.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ')
}

/** True when at least one dimension has a positive score to plot. */
export function hasRadarData(values: readonly (number | null)[]): boolean {
  return values.some((value) => value !== null && Number.isFinite(value) && value > 0)
}

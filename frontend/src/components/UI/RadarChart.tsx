import {
  RADAR_LABELS,
  hasRadarData,
  pointsAttribute,
  radarPoint,
  radarPolygon,
} from '../../lib/radar'

const CENTER = 180
const RADIUS = 88
const VIEW_WIDTH = 360
const VIEW_HEIGHT = 360
const RINGS = [0.25, 0.5, 0.75, 1]
const LINE_HEIGHT = 13

function summary(values: readonly (number | null)[]): string {
  const parts = RADAR_LABELS.map((label, index) => {
    const value = values[index]
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return `${label} not evaluated`
    }
    return `${label} ${Math.round(Math.min(100, Math.max(0, value)))}%`
  })
  return `Average dimension scores: ${parts.join(', ')}`
}

function axisLabel(index: number) {
  const point = radarPoint(index, RADAR_LABELS.length, 1, RADIUS + 16, CENTER)
  const angle = (Math.PI * 2 * index) / RADAR_LABELS.length - Math.PI / 2
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const anchor: 'middle' | 'start' | 'end' =
    Math.abs(cos) < 0.1 ? 'middle' : cos > 0 ? 'start' : 'end'
  return { ...point, anchor, sin }
}

interface RadarChartProps {
  /** Six 0–100 percentages in axis order; null when missing. */
  values: readonly (number | null)[]
  className?: string
}

export function RadarChart({ values, className = '' }: RadarChartProps) {
  const hasData = hasRadarData(values)
  const dataPoints = radarPolygon(values, RADIUS, CENTER)

  return (
    <div className={`relative mx-auto w-full max-w-[360px] ${className}`}>
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        className="h-auto w-full"
        role={hasData ? 'img' : undefined}
        aria-label={hasData ? summary(values) : undefined}
        aria-hidden={hasData ? undefined : true}
      >
        {RINGS.map((ring) => (
          <polygon
            key={ring}
            points={pointsAttribute(
              RADAR_LABELS.map((_, index) =>
                radarPoint(index, RADAR_LABELS.length, ring, RADIUS, CENTER),
              ),
            )}
            fill="none"
            stroke="#E4E4E7"
            strokeWidth="1"
          />
        ))}

        {RADAR_LABELS.map((_, index) => {
          const point = radarPoint(index, RADAR_LABELS.length, 1, RADIUS, CENTER)
          return (
            <line
              key={index}
              x1={CENTER}
              y1={CENTER}
              x2={point.x}
              y2={point.y}
              stroke="#E4E4E7"
              strokeWidth="1"
            />
          )
        })}

        {hasData ? (
          <>
            <polygon
              points={pointsAttribute(dataPoints)}
              fill="#4F46E5"
              fillOpacity="0.12"
              stroke="#4F46E5"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {values.map((value, index) => {
              if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) {
                return null
              }
              const point = radarPoint(
                index,
                RADAR_LABELS.length,
                Math.min(1, value / 100),
                RADIUS,
                CENTER,
              )
              return (
                <circle
                  key={index}
                  cx={point.x}
                  cy={point.y}
                  r="3"
                  fill="#FFFFFF"
                  stroke="#4F46E5"
                  strokeWidth="2"
                />
              )
            })}
          </>
        ) : null}

        {RADAR_LABELS.map((label, index) => {
          const position = axisLabel(index)
          const lines = label.split(' ')
          const firstBaseline =
            position.sin < -0.5
              ? position.y - (lines.length - 1) * LINE_HEIGHT
              : position.sin > 0.5
                ? position.y + LINE_HEIGHT
                : position.y + 4
          return (
            <text
              key={label}
              x={position.x}
              y={firstBaseline}
              textAnchor={position.anchor}
              fill="#71717A"
              fontSize="11"
              fontWeight="500"
            >
              {lines.map((line, lineIndex) => (
                <tspan key={line} x={position.x} dy={lineIndex === 0 ? 0 : LINE_HEIGHT}>
                  {line}
                </tspan>
              ))}
            </text>
          )
        })}
      </svg>

      {hasData ? null : (
        <p className="absolute left-1/2 top-1/2 w-44 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-surface px-3 py-2 text-center text-xs leading-relaxed text-muted">
          No dimension scores yet.
        </p>
      )}
    </div>
  )
}

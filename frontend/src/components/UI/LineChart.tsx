import { useEffect, useRef, useState } from 'react'

interface LineChartProps {
  /** Values 0–100 in reading order. */
  points: number[]
  /** Optional x-axis tick under each point. */
  labels?: string[]
  /** Height in px. Width is measured from the container. */
  height?: number
  /** Show a value badge on the last point. */
  showLastTooltip?: boolean
  label?: string
}

const GRID = [0, 25, 50, 75, 100]

const PAD_TOP = 26
const PAD_BOTTOM = 26
const PAD_X = 14

export function LineChart({
  points,
  labels,
  height = 220,
  showLastTooltip = false,
  label = 'Score trend',
}: LineChartProps) {
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(480)

  useEffect(() => {
    const element = container.current
    if (!element || typeof ResizeObserver === 'undefined') return
    // Measure instead of stretching a fixed viewBox, so dots stay circles at any width.
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width
      if (next) setWidth(Math.round(next))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const innerW = Math.max(width - PAD_X * 2, 1)
  const innerH = height - PAD_TOP - PAD_BOTTOM

  const x = (index: number) =>
    points.length <= 1 ? PAD_X + innerW / 2 : PAD_X + (index / (points.length - 1)) * innerW
  const y = (value: number) =>
    PAD_TOP + innerH - (Math.min(100, Math.max(0, value)) / 100) * innerH

  const coords = points.map((value, index) => ({ x: x(index), y: y(value), value }))
  const line = coords
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ')
  const baseline = height - PAD_BOTTOM
  const area = coords.length
    ? `${line} L${coords[coords.length - 1].x.toFixed(1)} ${baseline} L${coords[0].x.toFixed(1)} ${baseline} Z`
    : ''
  const last = coords[coords.length - 1]

  const badgeX = last
    ? Math.min(Math.max(last.x + 8, PAD_X), width - PAD_X - 34)
    : 0
  const badgeY = last ? Math.max(PAD_TOP, last.y - 30) : 0

  return (
    <div ref={container} className="w-full">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        className="block max-w-full"
      >
        <defs>
          <linearGradient id="line-chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {GRID.map((value) => (
          <line
            key={value}
            x1={PAD_X}
            x2={width - PAD_X}
            y1={y(value)}
            y2={y(value)}
            stroke="rgba(120,160,220,0.18)"
            strokeWidth="1"
          />
        ))}
        {area ? <path d={area} fill="url(#line-chart-fill)" /> : null}
        {coords.length > 1 ? (
          <path
            d={line}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {coords.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r="4"
            fill="#0f1f3a"
            stroke="#3b82f6"
            strokeWidth="2.5"
          />
        ))}
        {labels
          ? coords.map((point, index) => (
              <text
                key={index}
                x={point.x}
                y={height - 8}
                textAnchor={
                  index === 0 && coords.length > 1
                    ? 'start'
                    : index === coords.length - 1 && coords.length > 1
                      ? 'end'
                      : 'middle'
                }
                fontSize="11"
                fill="#8ba3c7"
              >
                {labels[index] ?? ''}
              </text>
            ))
          : null}
        {showLastTooltip && last ? (
          <g>
            <rect x={badgeX} y={badgeY} width="34" height="18" rx="5" fill="#3b82f6" />
            <text
              x={badgeX + 17}
              y={badgeY + 12.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#060e1c"
            >
              {Math.round(last.value)}
            </text>
          </g>
        ) : null}
      </svg>
    </div>
  )
}

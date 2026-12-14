interface LineChartProps {
  /** Values 0–100 in reading order. */
  points: number[]
  /** Height in px. Width is responsive. */
  height?: number
  /** Show a value badge on the last point. */
  showLastTooltip?: boolean
  label?: string
}

const GRID = [0, 25, 50, 75, 100]

export function LineChart({
  points,
  height = 180,
  showLastTooltip = false,
  label = 'Score trend',
}: LineChartProps) {
  const width = 480
  const padX = 12
  const padY = 10
  const innerW = width - padX * 2
  const innerH = height - padY * 2

  const x = (index: number) =>
    points.length <= 1 ? padX + innerW / 2 : padX + (index / (points.length - 1)) * innerW
  const y = (value: number) => padY + innerH - (Math.min(100, Math.max(0, value)) / 100) * innerH

  const coords = points.map((value, index) => ({ x: x(index), y: y(value), value }))
  const line = coords.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
  const area = coords.length
    ? `${line} L${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L${coords[0].x.toFixed(1)} ${height - padY} Z`
    : ''
  const last = coords[coords.length - 1]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className="h-auto w-full"
      style={{ height }}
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
          x1={padX}
          x2={width - padX}
          y1={y(value)}
          y2={y(value)}
          stroke="rgba(120,160,220,0.18)"
          strokeWidth="1"
        />
      ))}
      {area ? <path d={area} fill="url(#line-chart-fill)" /> : null}
      {coords.length > 1 ? (
        <path d={line} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
      {coords.map((point, index) => (
        <circle key={index} cx={point.x} cy={point.y} r="4" fill="#0f1f3a" stroke="#3b82f6" strokeWidth="2.5" />
      ))}
      {showLastTooltip && last ? (
        <g>
          <rect
            x={Math.min(width - padX - 36, last.x + 8)}
            y={Math.max(padY, last.y - 26)}
            width="34"
            height="18"
            rx="5"
            fill="#3b82f6"
          />
          <text
            x={Math.min(width - padX - 36, last.x + 8) + 17}
            y={Math.max(padY, last.y - 26) + 12.5}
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
  )
}

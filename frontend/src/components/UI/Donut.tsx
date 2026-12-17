interface DonutProps {
  /** 0–100, or null when nothing has been evaluated. */
  value: number | null
  /** Ring thickness in px. */
  thickness?: number
  label?: string
  tone?: 'teal' | 'blue' | 'warning' | 'danger'
  size?: number
}

const TONES = {
  teal: '#10B981',
  blue: '#4F46E5',
  warning: '#F59E0B',
  danger: '#DC2626',
} as const

export function Donut({
  value,
  thickness = 10,
  label,
  tone = 'teal',
  size = 120,
}: DonutProps) {
  const bounded = value === null ? 0 : Math.min(100, Math.max(0, value))
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  const dash = (bounded / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={
          value === null
            ? `${label ?? 'Score'}: not evaluated`
            : label
              ? `${label}: ${bounded}%`
              : `${bounded}%`
        }
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E4E4E7"
          strokeWidth={thickness}
        />
        {bounded > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={TONES[tone]}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference - dash}`}
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-semibold tabular-nums text-paper">
          {value === null ? '—' : `${bounded}%`}
        </span>
        {label ? <span className="mt-1 text-xs text-muted">{label}</span> : null}
      </div>
    </div>
  )
}

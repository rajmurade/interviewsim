interface ProgressBarProps {
  value: number
  max: number
  label: string
}

export function ProgressBar({ value, max, label }: ProgressBarProps) {
  const boundedMax = Math.max(max, 1)
  const percent = Math.min(100, Math.round((value / boundedMax) * 100))

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-1.5 w-full overflow-hidden rounded-full bg-panel-strong"
    >
      <div
        className="h-full rounded-full bg-amber transition-[width] duration-200"
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}

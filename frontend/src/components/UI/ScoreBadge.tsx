interface ScoreBadgeProps {
  label: string
  score: number | null
}

export function ScoreBadge({ label, score }: ScoreBadgeProps) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-2 last:border-b-0">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm font-semibold tabular-nums text-paper">
        {score === null ? '—' : score.toFixed(1)}
      </span>
    </div>
  )
}

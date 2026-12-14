import type { ReactNode } from 'react'
import { Card } from './Card'

interface StatCardProps {
  label: string
  value: string
  /** Percent change; sign decides green or red. */
  delta?: number
  deltaLabel?: string
  icon?: ReactNode
}

export function StatCard({
  label,
  value,
  delta,
  deltaLabel = 'vs last week',
  icon,
}: StatCardProps) {
  const positive = (delta ?? 0) >= 0

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
        {icon ? (
          <span className="text-muted" aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-paper">{value}</p>
      {delta !== undefined ? (
        <p
          className={`mt-1 text-xs font-semibold ${positive ? 'text-success' : 'text-danger'}`}
        >
          {positive ? '+' : ''}
          {delta}% <span className="font-normal text-muted">{deltaLabel}</span>
        </p>
      ) : null}
    </Card>
  )
}

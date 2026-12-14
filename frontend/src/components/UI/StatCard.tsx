import type { ReactNode } from 'react'
import { Card } from './Card'

export type StatTone = 'paper' | 'teal' | 'success' | 'danger' | 'muted'

const TONES: Record<StatTone, string> = {
  paper: 'text-paper',
  teal: 'text-teal',
  success: 'text-success',
  danger: 'text-danger',
  muted: 'text-muted',
}

interface StatCardProps {
  label: string
  value: string
  /** Colours the value; missing data should use "muted". */
  tone?: StatTone
  icon?: ReactNode
}

export function StatCard({ label, value, tone = 'paper', icon }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted">{label}</p>
        {icon ? (
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber/10 text-amber"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p className={`mt-4 text-3xl font-semibold tabular-nums tracking-tight ${TONES[tone]}`}>
        {value}
      </p>
    </Card>
  )
}

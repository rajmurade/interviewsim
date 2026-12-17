import type { ReactNode } from 'react'
import { Card } from './Card'

export type StatTone = 'paper' | 'teal' | 'success' | 'danger' | 'muted'

const TONES: Record<StatTone, string> = {
  paper: 'text-paper',
  teal: 'text-success',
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
  /** Short real-data line under the value. */
  subline?: string
}

export function StatCard({ label, value, tone = 'paper', icon, subline }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
        {icon ? (
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-muted"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p
        className={`mt-3 break-words text-[22px] font-semibold leading-tight tabular-nums tracking-tight xl:text-2xl ${TONES[tone]}`}
      >
        {value}
      </p>
      {subline ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted">{subline}</p>
      ) : null}
    </Card>
  )
}

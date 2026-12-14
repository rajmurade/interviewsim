import type { ReactNode } from 'react'

export type ChipTone = 'neutral' | 'blue' | 'teal' | 'success' | 'warning' | 'danger'

const tones: Record<ChipTone, string> = {
  neutral: 'border-line bg-white/[0.03] text-muted',
  blue: 'border-amber/40 bg-amber/10 text-paper',
  teal: 'border-teal/40 bg-teal/10 text-teal',
  success: 'border-success/40 bg-success/10 text-success',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  danger: 'border-danger/40 bg-danger/10 text-danger',
}

interface ChipProps {
  children: ReactNode
  tone?: ChipTone
  className?: string
}

export function Chip({ children, tone = 'neutral', className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[13px] font-medium leading-5 ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

/** Pill is the same shape as Chip; kept as its own name for status labels. */
export function Pill(props: ChipProps) {
  return <Chip {...props} />
}

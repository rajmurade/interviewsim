import type { ReactNode } from 'react'

export type ChipTone = 'neutral' | 'blue' | 'teal' | 'success' | 'warning' | 'danger'

const tones: Record<ChipTone, string> = {
  neutral: 'border-line bg-subtle text-body',
  blue: 'border-accent/20 bg-accent/10 text-accent',
  teal: 'border-success/20 bg-success/10 text-[#047857]',
  success: 'border-success/20 bg-success/10 text-[#047857]',
  warning: 'border-warning/30 bg-warning/10 text-[#b45309]',
  danger: 'border-danger/20 bg-danger/10 text-danger',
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

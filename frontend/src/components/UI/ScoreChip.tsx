import { scoreStatus } from '../../lib/score'
import type { ScoreStatus } from '../../lib/score'
import { Chip } from './Chip'
import type { ChipTone } from './Chip'

interface ScoreChipProps {
  /** Already converted 0–100; null when nothing has been evaluated. */
  percent: number | null
  className?: string
}

const TONES: Record<ScoreStatus, ChipTone> = {
  excellent: 'success',
  pass: 'success',
  review: 'warning',
  'needs-work': 'danger',
}

const LABELS: Record<ScoreStatus, string> = {
  excellent: 'Excellent',
  pass: 'Pass',
  review: 'Review',
  'needs-work': 'Needs work',
}

export function ScoreChip({ percent, className = '' }: ScoreChipProps) {
  if (percent === null) {
    return (
      <Chip tone="neutral" className={className}>
        —
      </Chip>
    )
  }

  const status = scoreStatus(percent)
  return (
    <Chip tone={TONES[status]} className={className}>
      {Math.round(percent)}% {LABELS[status]}
    </Chip>
  )
}

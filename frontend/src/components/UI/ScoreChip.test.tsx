import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ScoreChip } from './ScoreChip'

describe('ScoreChip', () => {
  it('renders an emerald chip for excellent and pass percentages', () => {
    const view = render(<ScoreChip percent={92} />)
    expect(screen.getByText('92% Excellent')).toHaveClass('bg-success/10')

    view.rerender(<ScoreChip percent={88} />)
    expect(screen.getByText('88% Pass')).toHaveClass('bg-success/10')
  })

  it('renders amber for review, red for needs work, and neutral for null', () => {
    const view = render(<ScoreChip percent={79} />)
    expect(screen.getByText('79% Review')).toHaveClass('bg-warning/10')

    view.rerender(<ScoreChip percent={64} />)
    expect(screen.getByText('64% Needs work')).toHaveClass('bg-danger/10')

    view.rerender(<ScoreChip percent={null} />)
    expect(screen.getByText('—')).toHaveClass('bg-subtle')
  })
})

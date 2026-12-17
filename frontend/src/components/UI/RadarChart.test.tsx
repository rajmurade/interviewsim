import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { hasRadarData, pointsAttribute, radarPoint, radarPolygon } from '../../lib/radar'
import { RadarChart } from './RadarChart'

describe('RadarChart geometry', () => {
  it('places axes clockwise from 12 o’clock and clamps fractions', () => {
    const top = radarPoint(0, 6, 1, 100, 150)
    expect(top.x).toBeCloseTo(150)
    expect(top.y).toBeCloseTo(50)

    const upperRight = radarPoint(1, 6, 1, 100, 150)
    expect(upperRight.x).toBeCloseTo(150 + 86.6025, 3)
    expect(upperRight.y).toBeCloseTo(100)

    const bottom = radarPoint(3, 6, 1, 100, 150)
    expect(bottom.x).toBeCloseTo(150)
    expect(bottom.y).toBeCloseTo(250)

    expect(radarPoint(0, 6, 2, 100, 150).y).toBeCloseTo(50)
    expect(radarPoint(0, 6, -1, 100, 150).y).toBeCloseTo(150)
    expect(radarPoint(0, 6, Number.NaN, 100, 150).y).toBeCloseTo(150)
  })

  it('treats missing values and zero as the centre when building the polygon', () => {
    const points = radarPolygon([100, null, 0, 50, 100, 100], 100, 150)
    expect(points[0].y).toBeCloseTo(50)
    expect(points[1].x).toBeCloseTo(150)
    expect(points[1].y).toBeCloseTo(150)
    expect(points[2].x).toBeCloseTo(150)
    expect(points[3].y).toBeCloseTo(200)
    expect(pointsAttribute(points).split(' ')).toHaveLength(6)
  })

  it('detects empty data', () => {
    expect(hasRadarData([null, 0, Number.NaN, null, 0, null])).toBe(false)
    expect(hasRadarData([null, 0, 40, null, null, null])).toBe(true)
  })
})

describe('RadarChart', () => {
  it('renders a labelled image with a text summary when data exists', () => {
    render(<RadarChart values={[75, 75, 88, 75, 57, 88]} />)

    const chart = screen.getByRole('img', { name: /Average dimension scores/ })
    expect(chart).toHaveAccessibleName(/Technical Knowledge 75%/)
    expect(chart).toHaveAccessibleName(/Completeness 57%/)
    expect(chart).toHaveAccessibleName(/Practical Application 88%/)
    expect(chart.querySelector('polygon[fill="#4F46E5"]')).not.toBeNull()
  })

  it('renders the neutral empty state instead of a degenerate shape', () => {
    render(<RadarChart values={[0, null, 0, null, Number.NaN, 0]} />)

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('No dimension scores yet.')).toBeInTheDocument()
    expect(document.querySelector('polygon[fill="#4F46E5"]')).toBeNull()
  })
})

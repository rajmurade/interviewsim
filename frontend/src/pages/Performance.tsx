import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../components/UI/Card'
import { Chip } from '../components/UI/Chip'
import { Donut } from '../components/UI/Donut'
import { LineChart } from '../components/UI/LineChart'
import { getMyPerformance } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { toPercent } from '../lib/score'
import type { Performance } from '../types/api'

export function Performance() {
  const token = useAuthStore((state) => state.token)
  const [data, setData] = useState<Performance | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!token) return
    let active = true
    getMyPerformance()
      .then((performance) => {
        if (active) setData(performance)
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [token])

  const scored = (data?.sessions ?? []).filter((session) => session.average !== null)
  const points = scored.map((session) => toPercent(session.average ?? 0))
  const overall =
    data?.overall_average === null || data?.overall_average === undefined
      ? null
      : toPercent(data.overall_average)
  const weak = new Set(data?.weak_topics ?? [])

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">
        Performance
      </p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Your performance
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Scores across your completed interviews. Use the weak topics to decide what to
        practise next.
      </p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card glow className="flex flex-col items-center justify-center gap-4 p-6">
          <Donut
            value={overall ?? 0}
            label={overall === null ? 'No scores yet' : 'Overall average'}
            tone="teal"
          />
          <p className="text-center text-sm text-muted">
            {data
              ? `${data.totals.evaluated} answers evaluated across ${data.totals.sessions} interviews.`
              : 'Sign in and complete an interview to build your trend.'}
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">
            Score trend
          </h2>
          {points.length > 1 ? (
            <div className="mt-4">
              <LineChart points={points} showLastTooltip label="Average score per interview" />
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">
              Two or more scored interviews will draw your trend here.
            </p>
          )}
        </Card>
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          Could not load your performance.
        </p>
      ) : null}

      {data && data.topics.length > 0 ? (
        <Card className="mt-6 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">
            Topics
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {data.topics.map((topic) => (
              <li key={topic.topic}>
                <Chip tone={weak.has(topic.topic) ? 'warning' : 'neutral'}>
                  {topic.topic.replaceAll('_', ' ')} · {toPercent(topic.avg)}%
                </Chip>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card className="mt-6 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">
            Topics
          </h2>
          <p className="mt-3 text-sm text-muted">
            Topic scores appear after your first evaluated answers.{' '}
            <Link
              to="/setup"
              className="font-semibold text-paper underline decoration-amber/60 underline-offset-4 hover:decoration-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Start an interview
            </Link>
            .
          </p>
        </Card>
      )}
    </div>
  )
}

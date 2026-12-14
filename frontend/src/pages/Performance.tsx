import { useEffect, useState } from 'react'
import { Card } from '../components/UI/Card'
import { LineChart } from '../components/UI/LineChart'
import { ProgressBar } from '../components/UI/ProgressBar'
import { getMyPerformance, getPerformance } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { formatShortDate, topicLabel } from '../lib/format'
import { toPercent } from '../lib/score'
import type { Performance as PerformanceData } from '../types/api'

interface Loaded {
  token: string | null
  data: PerformanceData | null
  error: boolean
}

export function Performance() {
  const token = useAuthStore((state) => state.token)
  const [state, setState] = useState<Loaded>({ token, data: null, error: false })

  useEffect(() => {
    let active = true
    const load = token ? getMyPerformance() : getPerformance()
    load
      .then((performance) => {
        if (active) setState({ token, data: performance, error: false })
      })
      .catch(() => {
        if (active) setState({ token, data: null, error: true })
      })
    return () => {
      active = false
    }
  }, [token])

  const current = state.token === token ? state : { token, data: null, error: false }
  const data = current.data

  const evaluated = (data?.sessions ?? [])
    .filter(
      (session): session is typeof session & { average: number } => session.average !== null,
    )
    .reverse()

  return (
    <div className="pb-8">
      <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Your performance
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Scores across your completed interviews. Use the weak topics to decide what to
        practise next.
      </p>

      {current.error ? (
        <p role="alert" className="mt-6 text-sm text-danger">
          Could not load your performance.
        </p>
      ) : null}

      <Card className="mt-8 p-6">
        <h2 className="text-lg font-semibold tracking-tight text-paper">
          Your Performance Trend
        </h2>
        {evaluated.length > 1 ? (
          <div className="mt-4">
            <LineChart
              points={evaluated.map((session) => toPercent(session.average))}
              labels={evaluated.map((session) => formatShortDate(session.date))}
              showLastTooltip
              label="Average score per interview"
            />
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            Two evaluated interviews unlock your trend.
          </p>
        )}
      </Card>

      <Card className="mt-6 p-6">
        <h2 className="text-lg font-semibold tracking-tight text-paper">Topic performance</h2>
        {data && data.topics.length > 0 ? (
          <ul className="mt-4 space-y-5">
            {data.topics.map((topic) => (
              <li key={topic.topic}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-paper">
                    {topicLabel(topic.topic)}
                  </span>
                  <span className="text-xs text-muted">
                    {topic.answers} {topic.answers === 1 ? 'answer' : 'answers'}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-4">
                  <div className="flex-1">
                    <ProgressBar
                      value={topic.avg}
                      max={10}
                      label={`${topicLabel(topic.topic)} average`}
                    />
                  </div>
                  <span className="w-12 text-right text-sm font-semibold tabular-nums text-paper">
                    {toPercent(topic.avg)}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted">
            No topics evaluated yet. Finish an interview to see how each topic scored.
          </p>
        )}
      </Card>
    </div>
  )
}

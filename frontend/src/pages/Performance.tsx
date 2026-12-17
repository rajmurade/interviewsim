import { useEffect, useState } from 'react'
import { Card } from '../components/UI/Card'
import { LineChart } from '../components/UI/LineChart'
import { ProgressBar } from '../components/UI/ProgressBar'
import { RadarChart } from '../components/UI/RadarChart'
import { SkeletonStatus } from '../components/UI/Skeleton'
import { getMyPerformance, getPerformance, getReport } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { formatShortDate, topicLabel } from '../lib/format'
import { toPercent } from '../lib/score'
import type {
  Performance as PerformanceData,
  PerformanceTopic,
  Report,
} from '../types/api'

interface Loaded {
  token: string | null
  data: PerformanceData | null
  /** Raw 0–10 averages in radar axis order; null until report fetches settle. */
  dimensions: (number | null)[] | null
  error: boolean
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function dimensionsOfReport(report: Report): (number | null)[] {
  if (report.overall.questions_evaluated === 0) {
    return Array.from({ length: 6 }, () => null)
  }
  const scored = report.answer_level.filter((item) => item.scores !== null)
  const meanScore = (key: 'completeness' | 'practical_application'): number | null =>
    mean(
      scored
        .map((item) => item.scores?.[key])
        .filter((value): value is number => typeof value === 'number' && Number.isFinite(value)),
    )
  return [
    report.technical.correctness,
    report.technical.problem_solving,
    report.communication.communication,
    report.technical.conceptual_understanding,
    meanScore('completeness'),
    meanScore('practical_application'),
  ]
}

/** Display-only six-dimension averages across reports; failed/missing axes are null. */
function averageDimensions(reports: Report[]): (number | null)[] {
  const perReport = reports.map(dimensionsOfReport)
  return Array.from({ length: 6 }, (_, axis) =>
    mean(
      perReport
        .map((values) => values[axis])
        .filter((value): value is number => value !== null && Number.isFinite(value)),
    ),
  )
}

function TopicRows({
  title,
  ids,
  topics,
}: {
  title: string
  ids: string[]
  topics: PerformanceTopic[]
}) {
  const rows = ids
    .map((id) => topics.find((topic) => topic.topic === id))
    .filter((topic): topic is PerformanceTopic => topic !== undefined)

  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">None noted.</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {rows.map((topic) => (
            <li key={topic.topic}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-sm font-medium text-paper">
                  {topicLabel(topic.topic)}
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-paper">
                  {toPercent(topic.avg)}%
                </span>
              </div>
              <div className="mt-2">
                <ProgressBar
                  value={topic.avg}
                  max={10}
                  label={`${topicLabel(topic.topic)} average`}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Performance() {
  const token = useAuthStore((state) => state.token)
  const [state, setState] = useState<Loaded>({
    token,
    data: null,
    dimensions: null,
    error: false,
  })

  useEffect(() => {
    let active = true
    const load = token ? getMyPerformance() : getPerformance()
    load
      .then((performance) => {
        if (!active) return
        setState({ token, data: performance, dimensions: null, error: false })
        const evaluatedIds = performance.sessions
          .filter((session) => session.evaluated > 0 || session.average !== null)
          .map((session) => session.session_id)
        if (evaluatedIds.length === 0) {
          setState((previous) =>
            previous.token === token
              ? { ...previous, dimensions: averageDimensions([]) }
              : previous,
          )
          return
        }
        Promise.allSettled(evaluatedIds.map((id) => getReport(id))).then((results) => {
          if (!active) return
          const reports = results
            .filter(
              (result): result is PromiseFulfilledResult<Report> => result.status === 'fulfilled',
            )
            .map((result) => result.value)
          setState((previous) =>
            previous.token === token
              ? { ...previous, dimensions: averageDimensions(reports) }
              : previous,
          )
        })
      })
      .catch(() => {
        if (active) setState({ token, data: null, dimensions: null, error: true })
      })
    return () => {
      active = false
    }
  }, [token])

  const current =
    state.token === token ? state : { token, data: null, dimensions: null, error: false }
  const data = current.data
  const dimensions = current.dimensions

  const evaluated = (data?.sessions ?? [])
    .filter(
      (session): session is typeof session & { average: number } => session.average !== null,
    )
    .reverse()

  return (
    <main className="pb-8">
      <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Your performance
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Scores across your completed interviews. Use the weak topics to decide what to
        practise next.
      </p>

      {current.error ? (
        <p
          role="alert"
          className="mt-6 rounded-lg border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          Could not load your performance.
        </p>
      ) : data === null ? (
        <SkeletonStatus label="Loading your performance" className="mt-8" />
      ) : (
        <>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-paper">
                Dimension Profile
              </h2>
              <p className="mt-1 text-sm text-muted">
                Average score across your evaluated answers.
              </p>
              <div className="mt-4">
                {dimensions === null ? (
                  <SkeletonStatus label="Loading dimension scores" />
                ) : (
                  <RadarChart
                    values={dimensions.map((value) => (value === null ? null : toPercent(value)))}
                  />
                )}
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-paper">
                Performance Topics
              </h2>
              {data.topics.length === 0 ? (
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  No topics evaluated yet. Finish an interview to see how each topic scored.
                </p>
              ) : (
                <div className="mt-4 space-y-6">
                  <TopicRows
                    title="Weakest Topics"
                    ids={data.weak_topics}
                    topics={data.topics}
                  />
                  <TopicRows
                    title="Strongest Topics"
                    ids={data.strong_topics}
                    topics={data.topics}
                  />
                </div>
              )}
            </Card>
          </div>

          <Card className="mt-6 p-5 sm:p-6">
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
        </>
      )}
    </main>
  )
}

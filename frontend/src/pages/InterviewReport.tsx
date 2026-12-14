import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { OFFLINE_EXPLANATION, OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { SkeletonStatus } from '../components/UI/Skeleton'
import {
  ApiError,
  createSession,
  getReport,
  getSession,
  startSession,
} from '../services/api'
import type {
  Difficulty,
  Duration,
  ExperienceLevel,
  InterviewType,
  JobRole,
  Mode,
  Report,
} from '../types/api'

function formatScore(value: number): string {
  return value.toFixed(1)
}

export function InterviewReport() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const location = useLocation()
  const id = Number(sessionId)
  const navigate = useNavigate()
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [authRequired, setAuthRequired] = useState(false)
  const [retryPending, setRetryPending] = useState(false)
  const [retryError, setRetryError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    async function load() {
      if (!Number.isInteger(id) || id <= 0) {
        setError('This report link is not valid.')
        return
      }
      try {
        const loaded = await getReport(id)
        if (active) setReport(loaded)
      } catch (caught) {
        if (!active) return
        if (caught instanceof ApiError && caught.status === 401) {
          setAuthRequired(true)
          return
        }
        setError(caught instanceof ApiError ? caught.detail : 'Could not load the report.')
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [id, reloadKey])

  async function handleRetry() {
    if (!Number.isInteger(id) || id <= 0) return
    setRetryPending(true)
    setRetryError(null)
    try {
      const session = await getSession(id)
      const created = await createSession({
        job_role: session.job_role as JobRole,
        experience_level: session.experience_level as ExperienceLevel,
        interview_type: session.interview_type as InterviewType,
        difficulty: session.difficulty as Difficulty,
        duration: session.duration as Duration,
        mode: session.mode as Mode,
      })
      await startSession(created.session_id)
      navigate(`/interview/${created.session_id}`)
    } catch (caught) {
      setRetryError(
        caught instanceof ApiError ? caught.detail : 'Could not start a new interview.',
      )
    } finally {
      setRetryPending(false)
    }
  }

  if (authRequired) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6">
        <OfflineBanner />
        <h1 className="text-2xl font-semibold tracking-tight text-paper">
          Report unavailable
        </h1>
        <p role="alert" className="mt-3 text-sm text-muted">
          Sign in to open this interview.
        </p>
        <div className="mt-8 flex gap-4">
          <Link
            to={`/login?next=${location.pathname}`}
            className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Sign in
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Home
          </Link>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6">
        <OfflineBanner />
        <h1 className="text-2xl font-semibold tracking-tight text-paper">
          Report unavailable
        </h1>
        <p role="alert" className="mt-3 text-sm text-muted">
          {error}
        </p>
        <div className="mt-8 flex gap-4">
          <Button
            onClick={() => {
              setError(null)
              setReloadKey((key) => key + 1)
            }}
          >
            Retry
          </Button>
          <Link
            to="/setup"
            className="inline-flex min-h-11 items-center rounded-md bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Back to setup
          </Link>
        </div>
      </main>
    )
  }

  if (!report) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-20">
        <OfflineBanner />
        <SkeletonStatus label="Loading the report" className="mt-8" />
      </main>
    )
  }

  const evaluated = report.overall.questions_evaluated

  return (
    <main className="mx-auto max-w-4xl px-6 pb-24 pt-12">
      <OfflineBanner />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">
            Report
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
            Interview report
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            {report.overall.summary}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void handleRetry()} disabled={retryPending}>
            {retryPending ? 'Starting…' : 'Retry with same settings'}
          </Button>
          <Link
            to="/setup"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Back to setup
          </Link>
        </div>
      </div>
      {retryError ? (
        <p role="alert" className="mt-4 text-sm text-amber">
          {retryError}
        </p>
      ) : null}

      {report.overall.questions_answered > 0 && evaluated === 0 ? (
        <p className="mt-6 rounded-md border border-line bg-panel px-4 py-3 text-sm leading-relaxed text-muted">
          {OFFLINE_EXPLANATION}
        </p>
      ) : null}

      <section aria-label="Overall performance" className="mt-12 border-t border-line pt-8">
        <div className="flex flex-wrap items-baseline gap-x-10 gap-y-4">
          <div>
            <p className="text-sm text-muted">Total score</p>
            {evaluated > 0 ? (
              <p className="mt-1 text-5xl font-semibold tabular-nums tracking-tight text-paper">
                {formatScore(report.overall.total_score)}
                <span className="text-xl text-muted"> / 10</span>
              </p>
            ) : (
              <p className="mt-2 text-lg text-muted">No answers evaluated yet.</p>
            )}
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dt className="text-muted">Answered</dt>
              <dd className="mt-1 font-semibold tabular-nums text-paper">
                {report.overall.questions_answered} / {report.overall.questions_planned}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Evaluated</dt>
              <dd className="mt-1 font-semibold tabular-nums text-paper">
                {report.overall.questions_evaluated}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Status</dt>
              <dd className="mt-1 font-semibold text-paper">
                {report.overall.completed ? 'Completed' : 'In progress'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-label="Score breakdown" className="mt-10 border-t border-line pt-8">
        <h2 className="text-lg font-semibold tracking-tight text-paper">Score breakdown</h2>
        {evaluated > 0 ? (
          <div className="mt-4 grid gap-x-10 gap-y-1 sm:grid-cols-2">
            <div className="grid gap-x-8 sm:grid-cols-2">
              <p className="text-sm text-muted sm:col-span-2">Technical</p>
              <div className="flex items-baseline justify-between border-b border-line py-2">
                <span className="text-sm text-muted">Correctness</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatScore(report.technical.correctness)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-b border-line py-2">
                <span className="text-sm text-muted">Understanding</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatScore(report.technical.conceptual_understanding)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-b border-line py-2">
                <span className="text-sm text-muted">Problem solving</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatScore(report.technical.problem_solving)}
                </span>
              </div>
            </div>
            <div className="grid gap-x-8 sm:grid-cols-2">
              <p className="text-sm text-muted sm:col-span-2">Communication</p>
              <div className="flex items-baseline justify-between border-b border-line py-2">
                <span className="text-sm text-muted">Clarity</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatScore(report.communication.communication)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">No answers evaluated yet.</p>
        )}
      </section>

      <section aria-label="Topic analysis" className="mt-10 border-t border-line pt-8">
        <h2 className="text-lg font-semibold tracking-tight text-paper">Topic analysis</h2>
        {report.topic_analysis.details.length > 0 ? (
          <div className="mt-5 space-y-4">
            {report.topic_analysis.details.map((topic) => (
              <div key={topic.topic}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm text-paper">
                    {topic.topic.replaceAll('_', ' ')}
                    <span className="ml-2 text-xs text-muted">
                      {topic.answers} {topic.answers === 1 ? 'answer' : 'answers'}
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatScore(topic.avg)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-panel-strong">
                  <div
                    className="h-full rounded-full bg-amber"
                    style={{ width: `${Math.min(100, Math.max(0, topic.avg * 10))}%` }}
                  />
                </div>
              </div>
            ))}
            <p className="text-sm text-muted">
              {report.topic_analysis.strong.length > 0
                ? `Strong: ${report.topic_analysis.strong.join(', ')}. `
                : ''}
              {report.topic_analysis.needs_revision.length > 0
                ? `Needs revision: ${report.topic_analysis.needs_revision.join(', ')}.`
                : ''}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">No topics analysed yet.</p>
        )}
      </section>

      <section aria-label="Answer by answer" className="mt-10 border-t border-line pt-8">
        <h2 className="text-lg font-semibold tracking-tight text-paper">Answer by answer</h2>
        {report.answer_level.length > 0 ? (
          <ol className="mt-4 space-y-8">
            {report.answer_level.map((item, index) => (
              <li key={`${index}-${item.question_text}`} className="border-t border-line pt-5">
                <p className="text-sm font-medium text-paper">
                  {index + 1}. {item.question_text}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {item.response_text ?? 'No answer recorded.'}
                </p>
                {item.scores ? (
                  <div className="mt-4 grid gap-x-8 sm:grid-cols-3">
                    {(
                      [
                        ['Correctness', item.scores.correctness],
                        ['Understanding', item.scores.understanding],
                        ['Completeness', item.scores.completeness],
                        ['Reasoning', item.scores.reasoning],
                        ['Practical', item.scores.practical_application],
                        ['Communication', item.scores.communication],
                      ] as const
                    ).map(([label, score]) => (
                      <div
                        key={label}
                        className="flex items-baseline justify-between border-b border-line py-2"
                      >
                        <span className="text-xs text-muted">{label}</span>
                        <span className="text-xs font-semibold tabular-nums">{score}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted">Not evaluated.</p>
                )}
                {item.feedback ? (
                  <p className="mt-3 text-sm leading-relaxed text-paper">{item.feedback}</p>
                ) : null}
                {item.missing_concepts.length > 0 ? (
                  <p className="mt-2 text-sm text-muted">
                    Missing concepts: {item.missing_concepts.join(', ')}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-muted">No answers to show.</p>
        )}
      </section>

      <section aria-label="Recommended practice" className="mt-10 border-t border-line pt-8">
        <h2 className="text-lg font-semibold tracking-tight text-paper">
          Recommended practice
        </h2>
        {report.recommended_practice.length > 0 ? (
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
            {report.recommended_practice.map((line) => (
              <li key={line} className="flex gap-3">
                <span aria-hidden="true" className="text-amber">
                  —
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Nothing further to practise from this session.</p>
        )}
      </section>

      <p className="mt-12 border-t border-line pt-6 text-sm leading-relaxed text-muted">
        {report.disclaimer}
      </p>
    </main>
  )
}

import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { Card } from '../components/UI/Card'
import { Chip } from '../components/UI/Chip'
import { Donut } from '../components/UI/Donut'
import { ProgressBar } from '../components/UI/ProgressBar'
import { SkeletonStatus } from '../components/UI/Skeleton'
import {
  ApiError,
  createSession,
  getReport,
  getSession,
  startSession,
} from '../services/api'
import { levelLabel, roleLabel, topicLabel, typeLabel } from '../lib/format'
import { toPercent } from '../lib/score'
import type {
  Difficulty,
  Duration,
  ExperienceLevel,
  InterviewSession,
  InterviewType,
  JobRole,
  Mode,
  Report,
} from '../types/api'

const ANSWER_SCORES = [
  ['Technical Knowledge', 'correctness'],
  ['Problem Solving', 'reasoning'],
  ['Communication', 'communication'],
  ['Conceptual Understanding', 'understanding'],
  ['Completeness', 'completeness'],
  ['Practical Application', 'practical_application'],
] as const

const quietLink =
  'inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink'

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
      <path d="m5 12.5 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4">
      <path d="M12 4 3.5 19.5h17L12 4Z" strokeLinejoin="round" />
      <path d="M12 9.5v4M12 16.5h.01" strokeLinecap="round" />
    </svg>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line pb-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-paper">{value}</dd>
    </div>
  )
}

export function InterviewReport() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const location = useLocation()
  const id = Number(sessionId)
  const navigate = useNavigate()
  const [report, setReport] = useState<Report | null>(null)
  const [session, setSession] = useState<InterviewSession | null>(null)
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
        // The report carries the scores; the session carries role and length.
        const [loaded, details] = await Promise.all([
          getReport(id),
          getSession(id).catch(() => null),
        ])
        if (active) {
          setReport(loaded)
          setSession(details)
        }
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
      const current = await getSession(id)
      const created = await createSession({
        job_role: current.job_role as JobRole,
        experience_level: current.experience_level as ExperienceLevel,
        interview_type: current.interview_type as InterviewType,
        difficulty: current.difficulty as Difficulty,
        duration: current.duration as Duration,
        mode: current.mode as Mode,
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
  const completed = report.overall.completed
  const overall = evaluated > 0 ? toPercent(report.overall.total_score) : null

  const scoredAnswers = report.answer_level.filter((item) => item.scores !== null)
  // The report aggregates four dimensions; the other two are means of the
  // stored per-answer scores. No score is recomputed.
  function meanOf(key: 'completeness' | 'practical_application'): number | null {
    if (scoredAnswers.length === 0) return null
    const total = scoredAnswers.reduce(
      (sum, item) => sum + (item.scores?.[key] ?? 0),
      0,
    )
    return total / scoredAnswers.length
  }

  const dimensions: { label: string; value: number | null }[] = [
    {
      label: 'Technical Knowledge',
      value: evaluated > 0 ? report.technical.correctness : null,
    },
    {
      label: 'Problem Solving',
      value: evaluated > 0 ? report.technical.problem_solving : null,
    },
    {
      label: 'Communication',
      value: evaluated > 0 ? report.communication.communication : null,
    },
    {
      label: 'Conceptual Understanding',
      value: evaluated > 0 ? report.technical.conceptual_understanding : null,
    },
    { label: 'Completeness', value: meanOf('completeness') },
    { label: 'Practical Application', value: meanOf('practical_application') },
  ]

  const missingCounts = new Map<string, number>()
  for (const item of report.answer_level) {
    if (!item.scores) continue
    for (const concept of item.missing_concepts) {
      missingCounts.set(concept, (missingCounts.get(concept) ?? 0) + 1)
    }
  }
  const topMissing =
    [...missingCounts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0]?.[0] ?? null

  const topicRows = [
    ...report.topic_analysis.strong.map((topic) => ({
      tone: 'success' as const,
      text: `Strong understanding of ${topicLabel(topic)}.`,
    })),
    ...report.topic_analysis.needs_revision.map((topic) => ({
      tone: 'warning' as const,
      text: `Needs more practice: ${topicLabel(topic)}.`,
    })),
  ]
  const insights = [
    ...topicRows.slice(0, topMissing ? 3 : 4),
    ...(topMissing
      ? [{ tone: 'warning' as const, text: `Missing concept: ${topMissing}.` }]
      : []),
  ]

  const weakest = report.topic_analysis.details.reduce<
    (typeof report.topic_analysis.details)[number] | null
  >((worst, topic) => (!worst || topic.avg < worst.avg ? topic : worst), null)
  const practiceLine = weakest
    ? (report.recommended_practice.find((line) =>
        line.startsWith(`Revise ${weakest.topic}`),
      ) ?? report.recommended_practice[0])
    : report.recommended_practice[0]
  const nextStep =
    evaluated > 0
      ? weakest
        ? `Your weakest topic is ${topicLabel(weakest.topic)}. ${
            practiceLine ?? 'Try another interview focused on it.'
          }`
        : (practiceLine ??
          'Keep practising to build a clearer picture of your strengths.')
      : ''

  return (
    <main className="pb-10">
      <div className="print:hidden">
        <OfflineBanner />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
            {completed ? 'Interview Complete!' : 'Interview in progress'}
          </h1>
          <p
            className={`mt-2 text-sm leading-relaxed ${
              completed ? 'text-muted' : 'text-warning'
            }`}
          >
            {completed
              ? 'Here’s your performance summary.'
              : 'View your report so far.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button onClick={() => window.print()}>Download Report</Button>
          <Button
            variant="quiet"
            onClick={() => void handleRetry()}
            disabled={retryPending}
          >
            {retryPending ? 'Starting…' : 'Retry with same settings'}
          </Button>
          <Link to="/setup" className={quietLink}>
            Back to setup
          </Link>
        </div>
      </div>
      {retryError ? (
        <p role="alert" className="mt-4 text-sm text-amber">
          {retryError}
        </p>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="p-6">
          <div className="flex flex-col items-center">
            <Donut value={overall} size={168} thickness={12} tone="teal" label="Overall Score" />
          </div>
          <h2 className="mt-8 text-lg font-semibold tracking-tight text-paper">
            Interview Details
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <DetailRow label="Role" value={session ? roleLabel(session.job_role) : '—'} />
            <DetailRow
              label="Level"
              value={session ? levelLabel(session.experience_level) : '—'}
            />
            <DetailRow
              label="Type"
              value={session ? typeLabel(session.interview_type) : '—'}
            />
            <DetailRow
              label="Duration"
              value={session ? `${session.duration} min` : '—'}
            />
            <div className="flex items-center justify-between gap-4 pt-1">
              <dt className="text-muted">Status</dt>
              <dd>
                <Chip tone={completed ? 'success' : 'warning'}>
                  {completed ? 'Completed' : 'In progress'}
                </Chip>
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold tracking-tight text-paper">
            Performance Breakdown
          </h2>
          {evaluated === 0 ? (
            <p className="mt-2 text-sm text-muted">No answers evaluated yet.</p>
          ) : null}
          <div className="mt-5 space-y-4">
            {dimensions.map(({ label, value }) => (
              <div key={label}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm text-paper">{label}</span>
                  <span className="text-sm font-semibold tabular-nums text-paper">
                    {value === null ? '—' : `${toPercent(value)}%`}
                  </span>
                </div>
                <div className="mt-2">
                  <ProgressBar value={value ?? 0} max={10} label={`${label} score`} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {evaluated === 0 ? (
          <Card className="p-6 lg:col-span-3">
            <h2 className="text-lg font-semibold tracking-tight text-paper">
              Key Insights
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              No answers evaluated yet.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {report.overall.questions_answered > 0
                ? 'Your answers are saved. Scores and insights appear here once evaluation succeeds.'
                : 'Finish the interview and evaluate your answers to see strengths, gaps and next steps.'}
            </p>
          </Card>
        ) : (
          <>
            <Card className="p-6 lg:col-span-2">
              <h2 className="text-lg font-semibold tracking-tight text-paper">
                Key Insights
              </h2>
              {insights.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {insights.map((insight) => (
                    <li
                      key={insight.text}
                      className="flex items-start gap-3 text-sm leading-relaxed text-paper"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 shrink-0 ${
                          insight.tone === 'success' ? 'text-success' : 'text-warning'
                        }`}
                      >
                        {insight.tone === 'success' ? <CheckIcon /> : <WarningIcon />}
                      </span>
                      <span>{insight.text}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  No standout strengths or gaps in this session.
                </p>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="text-lg font-semibold tracking-tight text-paper">
                Next Steps
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{nextStep}</p>
              <Link
                to="/setup"
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink print:hidden"
              >
                Start Another Interview
              </Link>
            </Card>
          </>
        )}
      </div>

      <section aria-label="Answer by answer" className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight text-paper">
          Answer by answer
        </h2>
        {report.answer_level.length > 0 ? (
          <ol className="mt-4 space-y-4">
            {report.answer_level.map((item, index) => (
              <li
                key={`${index}-${item.question_text}`}
                className="rounded-2xl border border-line bg-panel p-5"
              >
                <p className="text-sm font-medium text-paper">
                  {index + 1}. {item.question_text}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {item.response_text ?? 'No answer recorded.'}
                </p>
                {item.scores ? (
                  <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                    {ANSWER_SCORES.map(([label, key]) => (
                      <div
                        key={label}
                        className="flex items-baseline justify-between border-b border-line py-1.5"
                      >
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="text-xs font-semibold tabular-nums text-paper">
                          {toPercent(item.scores?.[key] ?? 0)}%
                        </dd>
                      </div>
                    ))}
                  </dl>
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

      <p className="mt-10 border-t border-line pt-6 text-sm leading-relaxed text-muted">
        {report.disclaimer}
      </p>
    </main>
  )
}

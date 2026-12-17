import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { Card } from '../components/UI/Card'
import { Chip } from '../components/UI/Chip'
import type { ChipTone } from '../components/UI/Chip'
import { Donut } from '../components/UI/Donut'
import { ProgressBar } from '../components/UI/ProgressBar'
import { ScoreChip } from '../components/UI/ScoreChip'
import { SkeletonStatus } from '../components/UI/Skeleton'
import {
  ApiError,
  createSession,
  getReport,
  getSession,
  startSession,
} from '../services/api'
import {
  formatDate,
  levelLabel,
  levelTag,
  roleLabel,
  topicLabel,
  typeLabel,
} from '../lib/format'
import { scoreStatus, toPercent } from '../lib/score'
import type { ScoreStatus } from '../lib/score'
import type {
  Difficulty,
  Duration,
  ExperienceLevel,
  InterviewSession,
  InterviewType,
  JobRole,
  Mode,
  Report,
  ReportAnswerLevel,
  ReportAnswerScores,
} from '../types/api'

const ANSWER_SCORES = [
  ['Technical Knowledge', 'correctness'],
  ['Problem Solving', 'reasoning'],
  ['Communication', 'communication'],
  ['Conceptual Understanding', 'understanding'],
  ['Completeness', 'completeness'],
  ['Practical Application', 'practical_application'],
] as const

/** Ring colour matches the ScoreChip band so one score never shows two states. */
const DONUT_TONE: Record<ScoreStatus, 'teal' | 'warning' | 'danger'> = {
  excellent: 'teal',
  pass: 'teal',
  review: 'warning',
  'needs-work': 'danger',
}

const primaryLink =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-paper px-5 text-sm font-semibold tracking-tight text-white transition-colors duration-150 hover:bg-paper/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

const secondaryLink =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-semibold tracking-tight text-paper transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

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

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line pb-2.5 text-sm last:border-b-0 last:pb-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-paper">{value}</dd>
    </div>
  )
}

function answerPercent(scores: ReportAnswerScores): number {
  const mean =
    ANSWER_SCORES.reduce((total, [, key]) => total + scores[key], 0) /
    ANSWER_SCORES.length
  return toPercent(mean)
}

function ConceptChips({
  label,
  items,
  tone,
}: {
  label: string
  items: string[]
  tone: ChipTone
}) {
  if (items.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      {items.map((item) => (
        <Chip key={item} tone={tone}>
          {item}
        </Chip>
      ))}
    </div>
  )
}

function InsightList({
  items,
  tone,
}: {
  items: string[]
  tone: 'success' | 'warning'
}) {
  if (items.length === 0) {
    return <p className="mt-3 text-sm text-muted">None noted.</p>
  }
  return (
    <ul className="mt-3 space-y-2.5">
      {items.map((text) => (
        <li key={text} className="flex items-start gap-2.5 text-sm leading-relaxed text-body">
          <span
            aria-hidden="true"
            className={`mt-0.5 shrink-0 ${tone === 'success' ? 'text-success' : 'text-warning'}`}
          >
            {tone === 'success' ? <CheckIcon /> : <WarningIcon />}
          </span>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  )
}

function AnswerCard({ item, index }: { item: ReportAnswerLevel; index: number }) {
  const percent = item.scores ? answerPercent(item.scores) : null
  const correct = item.correct_concepts ?? []
  const incorrect = item.incorrect_concepts ?? item.incorrect_claims ?? []
  const hasConcepts =
    correct.length > 0 || item.missing_concepts.length > 0 || incorrect.length > 0

  return (
    <li className="break-inside-avoid rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="min-w-0 flex-1 text-sm font-medium leading-relaxed text-paper">
          {index + 1}. {item.question_text}
        </p>
        <ScoreChip percent={percent} className="shrink-0" />
      </div>

      <div className="mt-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          Response
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-body">
          {item.response_text ?? 'No answer recorded.'}
        </p>
      </div>

      {item.scores ? (
        <dl className="mt-4 grid grid-cols-1 gap-x-5 gap-y-1 rounded-lg border border-line bg-subtle p-3 sm:grid-cols-3">
          {ANSWER_SCORES.map(([label, key]) => (
            <div key={label} className="flex items-baseline justify-between gap-2">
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

      {hasConcepts ? (
        <div className="mt-3 space-y-2 border-t border-line pt-3">
          <ConceptChips label="Correct" items={correct} tone="success" />
          <ConceptChips label="Missing" items={item.missing_concepts} tone="warning" />
          <ConceptChips label="Incorrect" items={incorrect} tone="danger" />
        </div>
      ) : null}

      {item.interviewer_reply ? (
        <p className="mt-3 rounded-lg border border-line bg-subtle px-4 py-3 text-sm leading-relaxed text-body">
          {item.interviewer_reply}
        </p>
      ) : null}
    </li>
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
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={`/login?next=${location.pathname}`} className={primaryLink}>
            Sign in
          </Link>
          <Link to="/" className={secondaryLink}>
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
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            onClick={() => {
              setError(null)
              setReloadKey((key) => key + 1)
            }}
          >
            Retry
          </Button>
          <Link to="/setup" className={secondaryLink}>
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

  const strengths = report.topic_analysis.strong.map(
    (topic) => `Strong understanding of ${topicLabel(topic)}.`,
  )
  const gaps = [
    ...report.topic_analysis.needs_revision.map(
      (topic) => `Needs more practice: ${topicLabel(topic)}.`,
    ),
    ...(topMissing ? [`Missing concept: ${topMissing}.`] : []),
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
            variant="secondary"
            onClick={() => void handleRetry()}
            disabled={retryPending}
          >
            {retryPending ? 'Starting…' : 'Retry with same settings'}
          </Button>
          <Link to="/setup" className={secondaryLink}>
            Back to setup
          </Link>
        </div>
      </div>
      {retryError ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          {retryError}
        </p>
      ) : null}

      <Card className="mt-8 p-5 sm:p-6">
        <div className="grid gap-8 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:gap-10">
          <div>
            <div className="flex flex-col items-center text-center">
              <Donut
                value={overall}
                size={150}
                thickness={12}
                tone={overall === null ? 'teal' : DONUT_TONE[scoreStatus(overall)]}
                label="Overall"
              />
              {overall !== null ? (
                <div className="mt-4">
                  <ScoreChip percent={overall} />
                </div>
              ) : null}
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {report.overall.summary}
              </p>
            </div>

            <h2 className="mt-8 text-base font-semibold tracking-tight text-paper">
              Interview Details
            </h2>
            <dl className="mt-4 space-y-2.5">
              <DetailRow label="Role" value={session ? roleLabel(session.job_role) : '—'} />
              <DetailRow
                label="Level"
                value={
                  session ? (
                    <span className="inline-flex items-center gap-1.5">
                      {levelLabel(session.experience_level)}
                      <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-medium text-muted">
                        {levelTag(session.experience_level)}
                      </span>
                    </span>
                  ) : (
                    '—'
                  )
                }
              />
              <DetailRow
                label="Type"
                value={session ? typeLabel(session.interview_type) : '—'}
              />
              <DetailRow
                label="Duration"
                value={session ? `${session.duration} min` : '—'}
              />
              <DetailRow
                label="Status"
                value={
                  <Chip tone={completed ? 'success' : 'warning'}>
                    {completed ? 'Completed' : 'In progress'}
                  </Chip>
                }
              />
              <DetailRow
                label="Date"
                value={
                  session
                    ? formatDate(session.completed_at ?? session.started_at)
                    : '—'
                }
              />
            </dl>
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-paper">
              Performance Breakdown
            </h2>
            {evaluated === 0 ? (
              <p className="mt-2 text-sm text-muted">No answers evaluated yet.</p>
            ) : null}
            <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
              {dimensions.map(({ label, value }) => (
                <div key={label} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-body">{label}</span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-paper">
                      {value === null ? '—' : `${toPercent(value)}%`}
                    </span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={value ?? 0} max={10} label={`${label} score`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {evaluated === 0 ? (
          <Card className="p-5 sm:p-6 md:col-span-3 print:break-inside-avoid">
            <h2 className="text-base font-semibold tracking-tight text-paper">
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
            <Card className="p-5 sm:p-6 md:col-span-2 print:break-inside-avoid">
              <h2 className="text-base font-semibold tracking-tight text-paper">
                Key Insights
              </h2>
              {strengths.length === 0 && gaps.length === 0 ? (
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  No standout strengths or gaps in this session.
                </p>
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                      Strengths
                    </h3>
                    <InsightList items={strengths} tone="success" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                      Gaps
                    </h3>
                    <InsightList items={gaps} tone="warning" />
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-5 sm:p-6 print:break-inside-avoid">
              <h2 className="text-base font-semibold tracking-tight text-paper">
                Next Steps
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{nextStep}</p>
              <Link to="/setup" className={`${primaryLink} mt-6 w-full print:hidden`}>
                Start Another Interview
              </Link>
            </Card>
          </>
        )}
      </div>

      <section aria-label="Answer by answer" className="mt-8">
        <h2 className="text-base font-semibold tracking-tight text-paper">
          Answer by answer
        </h2>
        {report.answer_level.length > 0 ? (
          <ol className="mt-4 space-y-4">
            {report.answer_level.map((item, index) => (
              <AnswerCard key={`${index}-${item.question_text}`} item={item} index={index} />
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

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { Skeleton } from '../components/UI/Skeleton'
import { ApiError, getReport, listSessions } from '../services/api'
import type { InterviewSession } from '../types/api'

const TYPE_LABELS: Record<string, string> = {
  technical: 'Technical interview',
  hr: 'HR interview',
  behavioural: 'Behavioural interview',
  coding: 'Coding interview',
  mixed: 'Mixed interview',
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  adaptive: 'Adaptive',
}

const STATUS_LABELS: Record<string, string> = {
  created: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
}

const features = [
  {
    title: 'Adaptive questions',
    text: 'Follow-ups and difficulty move with your last answers, not a fixed script.',
  },
  {
    title: 'Rubric-based evaluation',
    text: 'Each answer is checked against expected concepts and scored on six dimensions.',
  },
  {
    title: 'Per-topic report',
    text: 'A closing report shows strong topics, weak topics and what to practise next.',
  },
]

type ContinueProgress = { answered: number; planned: number }

function formatDate(value: string | null): string {
  if (!value) return '—'
  const hasZone = /[zZ]|[+-]\d\d:\d\d$/.test(value)
  const date = new Date(hasZone ? value : `${value}Z`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function typeLabel(value: string): string {
  return TYPE_LABELS[value] ?? value
}

function difficultyLabel(value: string): string {
  return DIFFICULTY_LABELS[value] ?? value
}

function statusLabel(value: string): string {
  return STATUS_LABELS[value] ?? value
}

export function Home() {
  const [sessions, setSessions] = useState<InterviewSession[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [authRequired, setAuthRequired] = useState(false)
  const [progress, setProgress] = useState<ContinueProgress | null>(null)
  const [progressError, setProgressError] = useState(false)

  useEffect(() => {
    let active = true
    listSessions()
      .then((loaded) => {
        if (active) setSessions(loaded)
      })
      .catch((caught) => {
        if (!active) return
        if (caught instanceof ApiError && caught.status === 401) {
          setAuthRequired(true)
          return
        }
        setLoadError('Could not load your interviews.')
      })
    return () => {
      active = false
    }
  }, [])

  const continueSession =
    sessions?.find((session) => session.status === 'in_progress') ?? null
  const continueId = continueSession?.session_id ?? null

  useEffect(() => {
    if (continueId === null) return
    let active = true
    getReport(continueId)
      .then((report) => {
        if (active) {
          setProgress({
            answered: report.overall.questions_answered,
            planned: report.overall.questions_planned,
          })
          setProgressError(false)
        }
      })
      .catch(() => {
        if (active) {
          setProgress(null)
          setProgressError(true)
        }
      })
    return () => {
      active = false
    }
  }, [continueId])

  const recent = sessions?.slice(0, 5) ?? []

  return (
    <main className="mx-auto max-w-6xl px-6 pb-24 pt-20 sm:pt-28">
      <OfflineBanner />
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">
        Practice interviews
      </p>
      <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-paper sm:text-6xl">
        Interview practice that responds to how you answer.
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
        A text interview that adapts its questions, scores every answer against a
        rubric, and ends with a per-topic report you can act on.
      </p>

      <div className="mt-10">
        {authRequired ? (
          <div className="rounded-md border border-line bg-panel p-6">
            <p className="text-sm text-muted">Sign in to see your interviews.</p>
            <Link
              to="/login?next=/"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Sign in
            </Link>
          </div>
        ) : continueSession ? (
          <section
            aria-label="Continue interview"
            className="flex flex-wrap items-end justify-between gap-6 rounded-md border border-line bg-panel p-6"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
                In progress
              </p>
              <p className="mt-2 text-lg font-semibold text-paper">
                {typeLabel(continueSession.interview_type)} ·{' '}
                {difficultyLabel(continueSession.difficulty)}
              </p>
              {progress ? (
                <p className="mt-1 text-sm text-muted">
                  {progress.answered} of {progress.planned} answered
                </p>
              ) : progressError ? (
                <p className="mt-1 text-sm text-muted">Progress unavailable</p>
              ) : (
                <div role="status">
                  <span className="sr-only">Loading progress</span>
                  <Skeleton className="mt-2 h-4 w-40" />
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/interview/${continueSession.session_id}`}
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Continue interview
              </Link>
              <Link
                to="/setup"
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-line px-6 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Start new interview
              </Link>
            </div>
          </section>
        ) : (
          <Link
            to="/setup"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-[#eeb45c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Start interview
          </Link>
        )}
      </div>

      {loadError ? (
        <p role="alert" className="mt-4 text-sm text-amber">
          {loadError}
        </p>
      ) : null}

      {recent.length > 0 ? (
        <section aria-labelledby="recent-heading" className="mt-16 border-t border-line pt-10">
          <h2 id="recent-heading" className="text-lg font-semibold tracking-tight">
            <Link
              to="/history"
              className="text-paper transition-colors duration-150 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Recent interviews
            </Link>
          </h2>
          <ul className="mt-4 divide-y divide-line">
            {recent.map((session) => (
              <li
                key={session.session_id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div>
                  <p className="text-sm font-medium text-paper">
                    {typeLabel(session.interview_type)} ·{' '}
                    {difficultyLabel(session.difficulty)}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(session.started_at ?? session.completed_at)} ·{' '}
                    {statusLabel(session.status)}
                  </p>
                </div>
                <Link
                  to={
                    session.status === 'completed'
                      ? `/report/${session.session_id}`
                      : `/interview/${session.session_id}`
                  }
                  className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-semibold text-paper transition-colors duration-150 hover:border-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  {session.status === 'completed' ? 'Report' : 'Continue'}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ul className="mt-24 grid gap-10 border-t border-line pt-10 sm:grid-cols-3">
        {features.map((feature) => (
          <li key={feature.title}>
            <h2 className="text-sm font-semibold tracking-tight text-paper">
              {feature.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}

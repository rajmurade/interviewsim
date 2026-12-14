import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { ProgressBar } from '../components/UI/ProgressBar'
import { SkeletonStatus } from '../components/UI/Skeleton'
import { ApiError, getMyPerformance, getPerformance } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import type { Performance, PerformanceSession } from '../types/api'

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

type HistoryFilter = 'all' | 'completed' | 'in_progress'

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'in_progress', label: 'In progress' },
]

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

const TOPIC_LABELS: Record<string, string> = {
  oop: 'OOP',
  apis: 'APIs',
}

function topicLabel(value: string): string {
  const known = TOPIC_LABELS[value]
  if (known) return known
  const spaced = value.replaceAll('_', ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

function average(value: number | null): string {
  return value === null ? '—' : value.toFixed(1)
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-line bg-panel p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-paper">{value}</p>
    </div>
  )
}

function sessionMeta(session: PerformanceSession): string {
  return [
    formatDate(session.date),
    statusLabel(session.status),
    `${session.answered} / ${session.planned} answered`,
  ].join(' · ')
}

export function History() {
  const token = useAuthStore((state) => state.token)
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const [showAll, setShowAll] = useState(false)
  const [state, setState] = useState<{
    token: string | null
    data: Performance | null
    error: boolean
    authRequired: boolean
  }>({ token, data: null, error: false, authRequired: false })

  useEffect(() => {
    let active = true
    const load = token ? getMyPerformance() : getPerformance()
    load
      .then((loaded) => {
        if (active) setState({ token, data: loaded, error: false, authRequired: false })
      })
      .catch((caught) => {
        if (!active) return
        const authRequired = caught instanceof ApiError && caught.status === 401
        setState({ token, data: null, error: !authRequired, authRequired })
      })
    return () => {
      active = false
    }
  }, [token])

  // A token change invalidates the previous account's data before the new fetch lands.
  const current =
    state.token === token ? state : { token, data: null, error: false, authRequired: false }
  const data = current.data
  const loadError = current.error
  const authRequired = current.authRequired

  const weakTopics =
    data?.topics.filter((topic) => data.weak_topics.includes(topic.topic)) ?? []
  const filteredSessions =
    data?.sessions.filter((session) => filter === 'all' || session.status === filter) ?? []
  const visibleSessions = showAll ? filteredSessions : filteredSessions.slice(0, 8)

  return (
    <main className="mx-auto max-w-6xl px-6 pb-24 pt-16 sm:pt-20">
      <OfflineBanner />
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">
        History
      </p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Your progress
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        {authRequired
          ? 'Your account keeps your interviews and scores.'
          : token
            ? 'Your interviews and scores.'
            : 'Every interview stored in this database. You are not signed in, so this is the shared local history. Sessions created before signing in are not linked to your account.'}
      </p>

      {authRequired ? (
        <div className="mt-8 rounded-md border border-line bg-panel p-6">
          <p className="text-sm text-muted">Sign in to see your interviews.</p>
          <Link
            to="/login?next=/history"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Sign in
          </Link>
        </div>
      ) : loadError ? (
        <p role="alert" className="mt-8 text-sm text-amber">
          Could not load your progress.
        </p>
      ) : data === null ? (
        <SkeletonStatus label="Loading your progress" className="mt-8" />
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Tile label="Interviews completed" value={String(data.totals.completed)} />
            <Tile label="Answers evaluated" value={String(data.totals.evaluated)} />
            <Tile label="Overall average" value={average(data.overall_average)} />
            <Tile
              label="Weakest topic"
              value={data.weak_topics[0] ? topicLabel(data.weak_topics[0]) : '—'}
            />
          </div>

          {data.totals.sessions === 0 ? (
            <div className="mt-10 rounded-md border border-line bg-panel p-6">
              <p className="text-sm text-muted">
                No interviews yet. Start one to see your progress.
              </p>
              <Link
                to="/setup"
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Start interview
              </Link>
            </div>
          ) : (
            <>
              {data.totals.evaluated === 0 ? (
                <p className="mt-8 text-sm text-muted">
                  No answers have been evaluated yet, so averages and topic scores
                  are empty.
                </p>
              ) : null}

              {data.topics.length > 0 ? (
                <section
                  aria-labelledby="topics-heading"
                  className="mt-12 border-t border-line pt-8"
                >
                  <h2
                    id="topics-heading"
                    className="text-lg font-semibold tracking-tight text-paper"
                  >
                    Topic performance
                  </h2>
                  <ul className="mt-4 space-y-5">
                    {data.topics.map((topic) => (
                      <li key={topic.topic}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-paper">
                            {topicLabel(topic.topic)}
                          </span>
                          <span className="text-xs text-muted">
                            {topic.answers} {topic.answers === 1 ? 'answer' : 'answers'} ·{' '}
                            {topic.avg.toFixed(1)}/10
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
                </section>
              ) : null}

              <section
                aria-labelledby="interviews-heading"
                className="mt-12 border-t border-line pt-8"
              >
                <h2
                  id="interviews-heading"
                  className="text-lg font-semibold tracking-tight text-paper"
                >
                  All interviews
                </h2>
                <div
                  role="group"
                  aria-label="Filter interviews"
                  className="mt-4 flex flex-wrap gap-2"
                >
                  {FILTERS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={filter === option.value}
                      onClick={() => {
                        setFilter(option.value)
                        setShowAll(false)
                      }}
                      className={`inline-flex min-h-11 items-center rounded-md border px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink ${
                        filter === option.value
                          ? 'border-amber text-paper'
                          : 'border-line text-muted hover:border-muted hover:text-paper'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                {visibleSessions.length === 0 ? (
                  <p className="mt-4 text-sm text-muted">No interviews match this filter.</p>
                ) : null}
                <ul className="mt-4 divide-y divide-line">
                  {visibleSessions.map((session) => (
                    <li
                      key={session.session_id}
                      className="flex flex-wrap items-center justify-between gap-4 py-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-paper">
                          {typeLabel(session.interview_type)} ·{' '}
                          {difficultyLabel(session.difficulty)}
                        </p>
                        <p className="mt-1 text-xs text-muted">{sessionMeta(session)}</p>
                        <p className="mt-1 text-xs text-muted">
                          {session.average === null
                            ? 'Not evaluated'
                            : `${session.average.toFixed(1)}/10`}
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
                {filteredSessions.length > 8 ? (
                  <div className="mt-4">
                    <Button variant="secondary" onClick={() => setShowAll((value) => !value)}>
                      {showAll ? 'Show recent 8' : `Show all ${filteredSessions.length}`}
                    </Button>
                  </div>
                ) : null}
              </section>

              {weakTopics.length > 0 ? (
                <section
                  aria-labelledby="practice-heading"
                  className="mt-12 border-t border-line pt-8"
                >
                  <h2
                    id="practice-heading"
                    className="text-lg font-semibold tracking-tight text-paper"
                  >
                    Recommended practice
                  </h2>
                  <ul className="mt-3 space-y-2">
                    {weakTopics.map((topic) => (
                      <li key={topic.topic} className="text-sm leading-relaxed text-muted">
                        Revise {topicLabel(topic.topic)}: {topic.answers}{' '}
                        {topic.answers === 1 ? 'answer' : 'answers'} averaging{' '}
                        {topic.avg.toFixed(1)}/10.
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          )}
        </>
      )}
    </main>
  )
}

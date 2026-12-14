import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { SessionRow } from '../components/SessionRow'
import { Button } from '../components/UI/Button'
import { ProgressBar } from '../components/UI/ProgressBar'
import { SkeletonStatus } from '../components/UI/Skeleton'
import { ApiError, getMyPerformance, getPerformance, listSessions } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { formatDate, levelLabel, roleLabel, topicLabel } from '../lib/format'
import { toPercent } from '../lib/score'
import type { InterviewSession, Performance, PerformanceSession } from '../types/api'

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

type HistoryFilter = 'all' | 'completed' | 'in_progress'

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'in_progress', label: 'In progress' },
]

function typeLabel(value: string): string {
  return TYPE_LABELS[value] ?? value
}

function difficultyLabel(value: string): string {
  return DIFFICULTY_LABELS[value] ?? value
}

function average(value: number | null): string {
  return value === null ? '—' : value.toFixed(1)
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-5">
      <p className="text-xs uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-paper">
        {value}
      </p>
    </div>
  )
}

function rowMeta(session: PerformanceSession, extra: InterviewSession | undefined): string {
  return [
    extra ? levelLabel(extra.experience_level) : difficultyLabel(session.difficulty),
    extra ? `${extra.duration} min` : null,
    formatDate(session.date),
  ]
    .filter(Boolean)
    .join(' · ')
}

export function History() {
  const token = useAuthStore((state) => state.token)
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const [showAll, setShowAll] = useState(false)
  const [sessions, setSessions] = useState<InterviewSession[]>([])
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
    listSessions()
      .then((rows) => {
        if (active) setSessions(rows)
      })
      .catch(() => {
        // Row titles fall back to the interview type when the list is unavailable.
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

  const byId = new Map(sessions.map((session) => [session.session_id, session]))
  const weakTopics =
    data?.topics.filter((topic) => data.weak_topics.includes(topic.topic)) ?? []
  const filteredSessions =
    data?.sessions.filter((session) => filter === 'all' || session.status === filter) ?? []
  // The aggregate already arrives newest first.
  const visibleSessions = showAll ? filteredSessions : filteredSessions.slice(0, 8)

  return (
    <main className="pb-8">
      <OfflineBanner />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
            Your progress
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            {authRequired
              ? 'Your account keeps your interviews and scores.'
              : token
                ? 'Your interviews and scores.'
                : 'Every interview stored in this database. You are not signed in, so this is the shared local history. Sessions created before signing in are not linked to your account.'}
          </p>
        </div>
        <Link
          to="/setup"
          className="inline-flex min-h-11 items-center rounded-full bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          New Interview
        </Link>
      </div>

      {authRequired ? (
        <div className="mt-8 rounded-xl border border-line bg-panel p-6">
          <p className="text-sm text-muted">Sign in to see your interviews.</p>
          <Link
            to="/login?next=/history"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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
            <div className="mt-10 rounded-xl border border-line bg-panel p-6">
              <p className="text-sm text-muted">
                No interviews yet. Start one to see your progress.
              </p>
              <Link
                to="/setup"
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-amber px-6 text-sm font-semibold tracking-tight text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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
                      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink ${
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
                  {visibleSessions.map((session) => {
                    const extra = byId.get(session.session_id)
                    return (
                      <li key={session.session_id}>
                        <SessionRow
                          title={
                            extra ? roleLabel(extra.job_role) : typeLabel(session.interview_type)
                          }
                          meta={rowMeta(session, extra)}
                          href={
                            session.status === 'completed'
                              ? `/report/${session.session_id}`
                              : `/interview/${session.session_id}`
                          }
                          score={
                            session.average === null ? null : toPercent(session.average)
                          }
                          status={session.status}
                        />
                      </li>
                    )
                  })}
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

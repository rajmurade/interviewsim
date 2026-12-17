import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { SessionHeader, SessionRow } from '../components/SessionRow'
import { Button } from '../components/UI/Button'
import { Card } from '../components/UI/Card'
import { ProgressBar } from '../components/UI/ProgressBar'
import { SkeletonStatus } from '../components/UI/Skeleton'
import { ApiError, getMyPerformance, getPerformance, listSessions } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import {
  formatDate,
  levelLabel,
  levelTag,
  modeLabel,
  roleLabel,
  topicLabel,
  typeLabel,
} from '../lib/format'
import { toPercent } from '../lib/score'
import type { InterviewSession, Performance, PerformanceSession } from '../types/api'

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

const primaryLink =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-paper px-5 text-sm font-semibold tracking-tight text-white transition-colors duration-150 hover:bg-paper/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

function difficultyLabel(value: string): string {
  return DIFFICULTY_LABELS[value] ?? value
}

function average(value: number | null): string {
  return value === null ? '—' : `${toPercent(value)}%`
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
      <p
        className={`mt-2 text-2xl font-semibold tabular-nums tracking-tight ${
          value === '—' ? 'text-muted' : 'text-paper'
        }`}
      >
        {value}
      </p>
    </div>
  )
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

  function row(session: PerformanceSession) {
    const extra = byId.get(session.session_id)
    return {
      title: extra ? roleLabel(extra.job_role) : typeLabel(session.interview_type),
      date: formatDate(session.date),
      level: extra ? levelLabel(extra.experience_level) : difficultyLabel(session.difficulty),
      levelTag: extra ? levelTag(extra.experience_level) : undefined,
      mode: extra ? modeLabel(extra.mode) : '—',
      href:
        session.status === 'completed'
          ? `/report/${session.session_id}`
          : `/interview/${session.session_id}`,
      score: session.average === null ? null : toPercent(session.average),
      status: session.status,
    }
  }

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
        <Link to="/setup" className={primaryLink}>
          + Interview
        </Link>
      </div>

      {authRequired ? (
        <div className="mt-8 rounded-xl border border-line bg-surface p-6">
          <p className="text-sm text-muted">Sign in to see your interviews.</p>
          <Link to="/login?next=/history" className={`${primaryLink} mt-4`}>
            Sign in
          </Link>
        </div>
      ) : loadError ? (
        <p
          role="alert"
          className="mt-8 rounded-lg border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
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
            <div className="mt-8 rounded-xl border border-line bg-surface p-6">
              <p className="text-sm text-muted">
                No interviews yet. Start one to see your progress.
              </p>
              <Link to="/setup" className={`${primaryLink} mt-4`}>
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
                <section aria-labelledby="topics-heading" className="mt-10">
                  <h2
                    id="topics-heading"
                    className="text-lg font-semibold tracking-tight text-paper"
                  >
                    Topic performance
                  </h2>
                  <Card className="mt-4 p-5 sm:p-6">
                    <ul className="space-y-5">
                      {data.topics.map((topic) => (
                        <li key={topic.topic}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-sm font-medium text-paper">
                              {topicLabel(topic.topic)}
                            </span>
                            <span className="text-xs text-muted">
                              {topic.answers} {topic.answers === 1 ? 'answer' : 'answers'} ·{' '}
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
                  </Card>
                </section>
              ) : null}

              <section aria-labelledby="interviews-heading" className="mt-10">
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
                      className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
                        filter === option.value
                          ? 'border-accent bg-accent/10 text-accent'
                          : 'border-line text-muted hover:bg-subtle hover:text-paper'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <Card className="mt-4">
                  <SessionHeader label="Role" />
                  {visibleSessions.length === 0 ? (
                    <p className="px-4 py-4 text-sm text-muted sm:px-6">
                      No interviews match this filter.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {visibleSessions.map((session) => {
                        const values = row(session)
                        return (
                          <li key={session.session_id}>
                            <SessionRow
                              title={values.title}
                              date={values.date}
                              level={values.level}
                              levelTag={values.levelTag}
                              mode={values.mode}
                              href={values.href}
                              score={values.score}
                              status={values.status}
                            />
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </Card>
                {filteredSessions.length > 8 ? (
                  <div className="mt-4">
                    <Button variant="secondary" onClick={() => setShowAll((value) => !value)}>
                      {showAll ? 'Show recent 8' : `Show all ${filteredSessions.length}`}
                    </Button>
                  </div>
                ) : null}
              </section>

              {weakTopics.length > 0 ? (
                <section aria-labelledby="practice-heading" className="mt-10">
                  <h2
                    id="practice-heading"
                    className="text-lg font-semibold tracking-tight text-paper"
                  >
                    Recommended practice
                  </h2>
                  <Card className="mt-4 p-5 sm:p-6">
                    <ul className="space-y-2">
                      {weakTopics.map((topic) => (
                        <li key={topic.topic} className="text-sm leading-relaxed text-muted">
                          Revise {topicLabel(topic.topic)}: {topic.answers}{' '}
                          {topic.answers === 1 ? 'answer' : 'answers'} averaging{' '}
                          {toPercent(topic.avg)}%.
                        </li>
                      ))}
                    </ul>
                  </Card>
                </section>
              ) : null}
            </>
          )}
        </>
      )}
    </main>
  )
}

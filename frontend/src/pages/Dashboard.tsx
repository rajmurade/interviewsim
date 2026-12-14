import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SessionRow } from '../components/SessionRow'
import { Card } from '../components/UI/Card'
import { LineChart } from '../components/UI/LineChart'
import { StatCard } from '../components/UI/StatCard'
import { getMyPerformance, getPerformance, listSessions } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { formatDate, formatShortDate, levelLabel, roleLabel, topicLabel } from '../lib/format'
import { toPercent } from '../lib/score'
import type { InterviewSession, Performance } from '../types/api'

const iconClass = 'h-5 w-5'

const overallIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
    <path d="M4 19.5h16" strokeLinecap="round" />
    <path d="m5.5 15 4-4 3 2.5 5.5-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const interviewsIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" strokeLinecap="round" />
  </svg>
)

const topicIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
    <path
      d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3.5Z"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const improvementIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass}>
    <path d="M4 17 10 11l3.5 3L20 7.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15 7.5h5v5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const trophyIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-8 w-8">
    <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" strokeLinejoin="round" />
    <path d="M8 5.5H5.5v1.5A3 3 0 0 0 8 10M16 5.5h2.5V7a3 3 0 0 1-2.5 3" strokeLinecap="round" />
    <path d="M12 13v4M9 20h6M10 17h4" strokeLinecap="round" />
  </svg>
)

interface Loaded {
  token: string | null
  data: Performance | null
  sessions: InterviewSession[]
  error: boolean
}

export function Dashboard() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const [state, setState] = useState<Loaded>({
    token,
    data: null,
    sessions: [],
    error: false,
  })

  useEffect(() => {
    let active = true
    const load = token ? getMyPerformance() : getPerformance()
    load
      .then((performance) => {
        if (active) {
          setState((previous) => ({
            token,
            data: performance,
            sessions: previous.token === token ? previous.sessions : [],
            error: false,
          }))
        }
      })
      .catch(() => {
        if (active) setState((previous) => ({ ...previous, token, data: null, error: true }))
      })
    listSessions()
      .then((rows) => {
        if (active) setState((previous) => ({ ...previous, token, sessions: rows }))
      })
      .catch(() => {
        // Recent rows are optional; the charts still render from the aggregate.
      })
    return () => {
      active = false
    }
  }, [token])

  const current = state.token === token ? state : { token, data: null, sessions: [], error: false }
  const data = current.data

  const evaluated = (data?.sessions ?? []).filter(
    (session): session is typeof session & { average: number } => session.average !== null,
  )
  // The aggregate arrives newest first; the chart reads oldest to newest.
  const latest = evaluated[0]
  const previous = evaluated[1]
  const improvement =
    latest && previous ? toPercent(latest.average) - toPercent(previous.average) : null

  const overall =
    data?.overall_average === null || data?.overall_average === undefined
      ? null
      : toPercent(data.overall_average)

  const topTopic =
    data && data.topics.length > 0
      ? data.topics.reduce((best, topic) => (topic.avg > best.avg ? topic : best))
      : null

  const weakestId = data?.weak_topics[0]
  const weakest = weakestId
    ? data?.topics.find((topic) => topic.topic === weakestId) ?? null
    : null

  const scores = new Map(
    (data?.sessions ?? [])
      .filter((session) => session.average !== null)
      .map((session) => [session.session_id, toPercent(session.average ?? 0)]),
  )

  const chart = evaluated.slice(0, 8).reverse()

  return (
    <div className="pb-8">
      <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        {user ? `Welcome back, ${user.name.split(' ')[0]}!` : 'Welcome to InterviewSim'}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Track your practice, spot weak topics, and start the next interview when you are
        ready.
      </p>

      {current.error ? (
        <p role="alert" className="mt-6 text-sm text-danger">
          Could not load your stats. Start an interview to begin tracking progress.
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Overall Score"
          value={overall === null ? '—' : `${overall}%`}
          tone={overall === null ? 'muted' : 'teal'}
          icon={overallIcon}
        />
        <StatCard label="Interviews" value={String(data?.totals.sessions ?? 0)} icon={interviewsIcon} />
        <StatCard
          label="Top Topic"
          value={topTopic ? topicLabel(topTopic.topic) : '—'}
          tone={topTopic ? 'paper' : 'muted'}
          icon={topicIcon}
        />
        <StatCard
          label="Improvement"
          value={
            improvement === null
              ? '—'
              : `${improvement >= 0 ? '+' : ''}${improvement}%`
          }
          tone={improvement === null ? 'muted' : improvement >= 0 ? 'success' : 'danger'}
          icon={improvementIcon}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold tracking-tight text-paper">
            Your Performance Trend
          </h2>
          {chart.length > 1 ? (
            <div className="mt-4">
              <LineChart
                points={chart.map((session) => toPercent(session.average))}
                labels={chart.map((session) => formatShortDate(session.date))}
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

        <Card className="flex flex-col p-6">
          <h2 className="text-lg font-semibold tracking-tight text-paper">
            Recommended Practice
          </h2>
          {weakest ? (
            <>
              <p className="mt-4 text-2xl font-semibold tracking-tight text-paper">
                {topicLabel(weakest.topic)}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Revise {topicLabel(weakest.topic)}: {weakest.answers}{' '}
                {weakest.answers === 1 ? 'answer' : 'answers'} averaging{' '}
                {weakest.avg.toFixed(1)}/10.
              </p>
              <Link
                to="/setup"
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Start Practice
              </Link>
            </>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Finish an interview to see what to practise next.
            </p>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-tight text-paper">
              Recent Interviews
            </h2>
            <Link
              to="/history"
              className="inline-flex min-h-11 items-center gap-1 rounded-md px-1 text-sm font-medium text-muted transition-colors duration-150 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              View All
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          {current.sessions.length > 0 ? (
            <ul className="mt-3 divide-y divide-line">
              {current.sessions.slice(0, 4).map((session) => {
                const score = scores.get(session.session_id) ?? null
                return (
                  <li key={session.session_id}>
                    <SessionRow
                      title={roleLabel(session.job_role)}
                      meta={`${levelLabel(session.experience_level)} · ${session.duration} min · ${formatDate(
                        session.completed_at ?? session.started_at,
                      )}`}
                      href={
                        session.status === 'completed'
                          ? `/report/${session.session_id}`
                          : `/interview/${session.session_id}`
                      }
                      score={score}
                      status={session.status}
                    />
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">No interviews yet.</p>
          )}
        </Card>

        {evaluated.length >= 2 ? (
          <Card glow className="flex flex-col items-center justify-center p-6 text-center">
            <span className="text-amber" aria-hidden="true">
              {trophyIcon}
            </span>
            <h2 className="mt-3 text-lg font-semibold tracking-tight text-paper">
              Great Progress!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Every evaluated interview sharpens your next answer. Keep the streak going.
            </p>
          </Card>
        ) : null}
      </div>
    </div>
  )
}

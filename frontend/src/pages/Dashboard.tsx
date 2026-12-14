import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../components/UI/Card'
import { StatCard } from '../components/UI/StatCard'
import { getMyPerformance } from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { toPercent } from '../lib/score'
import type { Performance } from '../types/api'

export function Dashboard() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const [data, setData] = useState<Performance | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!token) return
    let active = true
    getMyPerformance()
      .then((performance) => {
        if (active) setData(performance)
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [token])

  const average =
    data?.overall_average === null || data?.overall_average === undefined
      ? '—'
      : `${toPercent(data.overall_average)}%`

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">Dashboard</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        {user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Welcome to InterviewSim'}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Track your practice, spot weak topics, and start the next interview when you are
        ready.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Overall average" value={average} />
        <StatCard label="Interviews completed" value={String(data?.totals.completed ?? 0)} />
        <StatCard label="Answers evaluated" value={String(data?.totals.evaluated ?? 0)} />
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          Could not load your stats. Start an interview to begin tracking progress.
        </p>
      ) : null}

      <Card glow className="mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-paper">
              Ready for another round?
            </h2>
            <p className="mt-1 text-sm text-muted">
              Pick a role, difficulty, and interview type. It takes under a minute.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/setup"
              className="inline-flex min-h-11 items-center rounded-lg bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              New interview
            </Link>
            <Link
              to="/performance"
              className="inline-flex min-h-11 items-center rounded-lg border border-line px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-amber/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              View performance
            </Link>
          </div>
        </div>
      </Card>
    </div>
  )
}

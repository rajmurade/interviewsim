import { Link } from 'react-router-dom'
import { Pill } from './UI/Chip'
import { ScoreChip } from './UI/ScoreChip'

export const SESSION_GRID =
  'md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.7fr)_auto]'

interface SessionRowProps {
  title: string
  date: string
  level: string
  levelTag?: string
  mode: string
  href: string
  /** Already converted 0–100; null when no evaluated answer. */
  score: number | null
  status: string
}

/** Column header for the session ledger; hidden on the stacked mobile layout. */
export function SessionHeader({ label }: { label: string }) {
  return (
    <div
      aria-hidden="true"
      className={`hidden items-center gap-x-3 border-b border-line bg-subtle px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted sm:px-6 md:grid ${SESSION_GRID}`}
    >
      <span>{label}</span>
      <span>Date</span>
      <span>Level</span>
      <span>Mode</span>
      <span className="text-right">Score</span>
    </div>
  )
}

export function SessionRow({
  title,
  date,
  level,
  levelTag,
  mode,
  href,
  score,
  status,
}: SessionRowProps) {
  return (
    <Link
      to={href}
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg px-4 py-3 transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas sm:px-6 md:items-center md:gap-y-0 ${SESSION_GRID}`}
    >
      <span className="col-start-1 row-start-1 min-w-0 truncate text-sm font-medium text-paper">
        {title}
      </span>
      <span className="col-start-2 row-start-1 justify-self-end md:col-start-5">
        {score !== null ? (
          <ScoreChip percent={score} />
        ) : status === 'in_progress' ? (
          <Pill tone="warning">In progress</Pill>
        ) : (
          <ScoreChip percent={null} />
        )}
      </span>
      <span className="col-span-2 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted md:contents md:text-sm">
        <span className="min-w-0 truncate md:col-start-2 md:row-start-1">{date}</span>
        <span className="flex min-w-0 items-center gap-1.5 md:col-start-3 md:row-start-1">
          {levelTag ? (
            <span className="shrink-0 rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-semibold text-body">
              {levelTag}
            </span>
          ) : null}
          <span className="truncate">{level}</span>
        </span>
        <span className="min-w-0 truncate md:col-start-4 md:row-start-1">{mode}</span>
      </span>
    </Link>
  )
}

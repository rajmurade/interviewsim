import { Link } from 'react-router-dom'
import { Pill } from './UI/Chip'

interface SessionRowProps {
  title: string
  meta: string
  href: string
  /** Already converted 0–100; null when the session has no evaluated answer. */
  score: number | null
  status: string
}

export function SessionRow({ title, meta, href, score, status }: SessionRowProps) {
  return (
    <Link
      to={href}
      className="flex min-h-11 items-center gap-3 rounded-xl px-1 py-3 transition-colors duration-150 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber/15 text-sm font-semibold text-amber"
      >
        {title.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-paper">{title}</span>
        <span className="mt-0.5 block truncate text-xs text-muted">{meta}</span>
      </span>
      {score !== null ? (
        <Pill tone="teal">{score}%</Pill>
      ) : status === 'in_progress' ? (
        <Pill tone="warning">In progress</Pill>
      ) : (
        <span className="px-2 text-sm text-muted">—</span>
      )}
    </Link>
  )
}

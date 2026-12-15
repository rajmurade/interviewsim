import { Link } from 'react-router-dom'
import { LogoMark } from './LogoMark'
import { useAuthStore } from '../stores/authStore'

const linkClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:px-3'

const primaryClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-amber px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink'

export function MarketingHeader() {
  const user = useAuthStore((state) => state.user)

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
        <Link
          to="/"
          aria-label="InterviewSim home"
          className="flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold tracking-tight text-paper transition-colors duration-150 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          <LogoMark size={28} />
          <span className="hidden sm:inline">InterviewSim</span>
        </Link>

        <nav aria-label="Marketing" className="hidden items-center gap-1 md:flex">
          <a href="/" className={linkClass}>
            Home
          </a>
          <a href="/#features" className={linkClass}>
            Features
          </a>
          <a href="/#how-it-works" className={linkClass}>
            How It Works
          </a>
          <a href="/#pricing" className={linkClass}>
            Pricing
          </a>
        </nav>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <Link to="/dashboard" className={linkClass}>
                Dashboard
              </Link>
              <span
                className="hidden min-w-0 max-w-40 truncate text-sm text-muted lg:inline"
                title={user.name}
              >
                {user.name}
              </span>
            </>
          ) : (
            <Link to="/login" className={linkClass}>
              Sign In
            </Link>
          )}
          <Link to="/setup" className={primaryClass}>
            Get Started
          </Link>
        </div>
      </div>
    </header>
  )
}

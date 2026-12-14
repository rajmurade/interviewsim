import { Link } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

const linkClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:px-3'

const primaryClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-md bg-amber px-3 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink'

export function MarketingHeader() {
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
        <Link
          to="/"
          className="shrink-0 text-sm font-semibold tracking-tight text-paper transition-colors duration-150 hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          InterviewSim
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
          <Link to="/history" className={linkClass}>
            History
          </Link>
          {user ? (
            <>
              <span
                className="hidden min-w-0 max-w-40 truncate text-sm text-muted sm:inline"
                title={user.name}
              >
                {user.name}
              </span>
              <button type="button" onClick={signOut} className={linkClass}>
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" className={linkClass}>
              Sign in
            </Link>
          )}
          <Link to="/setup" aria-label="Start interview" className={primaryClass}>
            Get Started
          </Link>
        </div>
      </div>
    </header>
  )
}

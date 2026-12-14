import { Link } from 'react-router-dom'
import { Card } from '../components/UI/Card'
import { Chip } from '../components/UI/Chip'
import { useAuthStore } from '../stores/authStore'

export function Settings() {
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">Settings</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Account settings
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Your account keeps your interviews and scores in one place.
      </p>

      <Card className="mt-8 max-w-xl p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">
          Profile
        </h2>
        {user ? (
          <>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
                <dt className="text-muted">Name</dt>
                <dd className="font-medium text-paper">{user.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Email</dt>
                <dd className="font-medium text-paper">{user.email}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={signOut}
              className="mt-6 inline-flex min-h-11 items-center rounded-lg border border-line px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-danger/60 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Log out
            </button>
          </>
        ) : (
          <div className="mt-4 space-y-3">
            <Chip tone="blue">Signed out</Chip>
            <p className="text-sm text-muted">
              Sign in to keep your history and performance across devices.
            </p>
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center rounded-lg bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Sign in
            </Link>
          </div>
        )}
      </Card>
    </div>
  )
}

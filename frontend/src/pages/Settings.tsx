import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../components/UI/Card'
import { useAuthStore } from '../stores/authStore'
import { readMuted, writeMuted } from '../lib/preferences'

export function Settings() {
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  const [speaks, setSpeaks] = useState(() => !readMuted())

  function toggleSpeaks() {
    const next = !speaks
    setSpeaks(next)
    writeMuted(!next)
  }

  return (
    <div className="pb-8">
      <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Account settings
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Your account keeps your interviews and scores in one place.
      </p>

      {user ? (
        <>
          <Card className="mt-8 max-w-xl p-6">
            <h2 className="text-lg font-semibold tracking-tight text-paper">Profile</h2>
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
              Sign out
            </button>
          </Card>

          <Card className="mt-6 max-w-xl p-6">
            <h2 className="text-lg font-semibold tracking-tight text-paper">Interviewer voice</h2>
            <button
              type="button"
              role="switch"
              aria-checked={speaks}
              onClick={toggleSpeaks}
              className="mt-4 flex min-h-11 w-full items-center justify-between gap-4 rounded-lg text-left text-sm text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              <span>The interviewer speaks questions</span>
              <span
                aria-hidden="true"
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${
                  speaks ? 'bg-amber' : 'border border-line bg-panel-strong'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-paper transition-transform duration-150 ${
                    speaks ? 'translate-x-[22px]' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Turn this off to keep the interviewer silent. Every question stays on screen.
            </p>
          </Card>

          <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted">
            Anonymous interviews are shared on this device. They are not linked to your
            account.
          </p>
        </>
      ) : (
        <Card className="mt-8 max-w-xl p-6">
          <h2 className="text-lg font-semibold tracking-tight text-paper">Anonymous mode</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            You are not signed in. Anonymous interviews are shared on this device, so anyone
            using it can see them. Sign in to keep your history with your account.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-amber px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Sign In
          </Link>
        </Card>
      )}
    </div>
  )
}

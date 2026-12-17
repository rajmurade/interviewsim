import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../components/UI/Card'
import { useAuthStore } from '../stores/authStore'
import { readMuted, writeMuted } from '../lib/preferences'

const primaryLink =
  'mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-paper px-5 text-sm font-semibold tracking-tight text-white transition-colors duration-150 hover:bg-[#27272A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

const signOutButton =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-semibold text-paper transition-colors duration-150 hover:border-danger/40 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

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
    <div className="mx-auto w-full max-w-2xl pb-8">
      <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        Account settings
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Your account keeps your interviews and scores in one place.
      </p>

      {user ? (
        <>
          <section aria-labelledby="account-heading" className="mt-8">
            <h2
              id="account-heading"
              className="text-lg font-semibold tracking-tight text-paper"
            >
              Account
            </h2>
            <Card className="mt-4 p-5 sm:p-6">
              <dl className="space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
                  <dt className="text-muted">Name</dt>
                  <dd className="font-medium text-paper">{user.name}</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <dt className="text-muted">Email</dt>
                  <dd className="break-all font-medium text-paper">{user.email}</dd>
                </div>
              </dl>
            </Card>
          </section>

          <section aria-labelledby="preferences-heading" className="mt-8">
            <h2
              id="preferences-heading"
              className="text-lg font-semibold tracking-tight text-paper"
            >
              Preferences
            </h2>
            <Card className="mt-4 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <label
                    id="interviewer-voice-label"
                    htmlFor="interviewer-voice"
                    className="text-sm font-medium text-paper"
                  >
                    The interviewer speaks questions
                  </label>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    Turn this off to keep the interviewer silent. Every question stays on
                    screen.
                  </p>
                </div>
                <button
                  id="interviewer-voice"
                  type="button"
                  role="switch"
                  aria-checked={speaks}
                  aria-labelledby="interviewer-voice-label"
                  onClick={toggleSpeaks}
                  className="flex min-h-11 min-w-12 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                >
                  <span
                    aria-hidden="true"
                    className={`relative block h-6 w-11 rounded-full transition-colors duration-150 ${
                      speaks ? 'bg-accent' : 'border border-line bg-subtle'
                    }`}
                  >
                    <span
                      className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-surface transition-transform duration-150 ${
                        speaks
                          ? 'translate-x-[22px] border border-transparent'
                          : 'translate-x-0.5 border border-line'
                      }`}
                    />
                  </span>
                </button>
              </div>
            </Card>
          </section>

          <section aria-labelledby="session-heading" className="mt-8">
            <h2
              id="session-heading"
              className="text-lg font-semibold tracking-tight text-paper"
            >
              Session
            </h2>
            <Card className="mt-4 p-5 sm:p-6">
              <button type="button" onClick={signOut} className={signOutButton}>
                Sign out
              </button>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                Anonymous interviews are shared on this device. They are not linked to your
                account.
              </p>
            </Card>
          </section>
        </>
      ) : (
        <Card className="mt-8 p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-paper">Anonymous mode</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            You are not signed in. Anonymous interviews are shared on this device, so anyone
            using it can see them. Sign in to keep your history with your account.
          </p>
          <Link to="/login" className={primaryLink}>
            Sign In
          </Link>
        </Card>
      )}
    </div>
  )
}

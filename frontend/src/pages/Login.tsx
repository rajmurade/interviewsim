import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { LogoMark } from '../components/LogoMark'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { Card } from '../components/UI/Card'
import { Field } from '../components/UI/Field'
import { ApiError, getMe, login, register } from '../services/api'
import { useAuthStore } from '../stores/authStore'

type Mode = 'signin' | 'register'

const inputClassName =
  'min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-paper transition-colors duration-150 placeholder:text-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

const linkClassName =
  'inline-flex min-h-11 items-center rounded-lg px-1 font-semibold text-paper underline-offset-4 transition-colors duration-150 hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

export function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const signIn = useAuthStore((state) => state.signIn)
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const requested = params.get('next')
  const next =
    requested && requested.startsWith('/') && !requested.startsWith('//')
      ? requested
      : '/'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError(null)
    try {
      if (mode === 'register') {
        const user = await register({ name, email, password })
        const token = await login({ email, password })
        signIn(token.access_token, user)
      } else {
        const token = await login({ email, password })
        const user = await getMe(token.access_token)
        signIn(token.access_token, user)
      }
      navigate(next, { replace: true })
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.detail
          : 'Could not sign you in. Is the backend running?',
      )
    } finally {
      setPending(false)
    }
  }

  function switchMode(nextMode: Mode) {
    setMode(nextMode)
    setError(null)
  }

  return (
    <main className="mx-auto w-full max-w-md px-6 pb-24 pt-12 sm:pt-16">
      <OfflineBanner />
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <LogoMark size={36} />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-paper">
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {mode === 'signin'
              ? 'Your interviews and scores are kept with your account.'
              : 'Optional: keep your interviews and scores across visits.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
          {mode === 'register' ? (
            <Field label="Name" htmlFor="name">
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClassName}
              />
            </Field>
          ) : null}

          <Field label="Email" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClassName}
            />
          </Field>

          <Field label="Password" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClassName}
            />
          </Field>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-danger/20 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={pending} className="w-full">
            {pending
              ? 'Please wait…'
              : mode === 'signin'
                ? 'Sign in'
                : 'Create account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {mode === 'signin' ? 'New here?' : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => switchMode(mode === 'signin' ? 'register' : 'signin')}
            className={linkClassName}
          >
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </button>
        </p>

        <p className="mt-3 text-center">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            Back to home
          </Link>
        </p>
      </Card>
    </main>
  )
}

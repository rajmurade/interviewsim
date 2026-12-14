import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { OfflineBanner } from '../components/OfflineBanner'
import { Button } from '../components/UI/Button'
import { Field } from '../components/UI/Field'
import { ApiError, getMe, login, register } from '../services/api'
import { useAuthStore } from '../stores/authStore'

type Mode = 'signin' | 'register'

const inputClassName =
  'min-h-11 w-full rounded-md border border-line bg-panel px-3 text-sm text-paper transition-colors duration-150 placeholder:text-muted focus-visible:border-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink'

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
    <main className="mx-auto max-w-md px-6 pb-24 pt-16 sm:pt-20">
      <OfflineBanner />
      <h1 className="text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
        {mode === 'signin' ? 'Sign in' : 'Create your account'}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {mode === 'signin'
          ? 'Your interviews and scores are kept with your account.'
          : 'Optional: keep your interviews and scores across visits.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-6">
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
          <p role="alert" className="text-sm text-danger">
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

      <p className="mt-6 text-sm text-muted">
        {mode === 'signin' ? 'New here?' : 'Already have an account?'}{' '}
        <button
          type="button"
          onClick={() => switchMode(mode === 'signin' ? 'register' : 'signin')}
          className="font-semibold text-paper underline-offset-4 transition-colors duration-150 hover:text-amber hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          {mode === 'signin' ? 'Create an account' : 'Sign in'}
        </button>
      </p>
    </main>
  )
}

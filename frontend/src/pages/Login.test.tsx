import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { resetHealthCache } from '../hooks/useLlmConfigured'
import { History } from '../pages/History'
import { jsonResponse } from '../test/http'
import { useAuthStore } from '../stores/authStore'
import type { InterviewSession, User } from '../types/api'

const API = 'http://localhost:8000'

const USER: User = {
  user_id: 7,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  created_at: '2026-12-14T10:00:00Z',
}

const SESSION: InterviewSession = {
  session_id: 3,
  user_id: USER.user_id,
  job_role: 'python',
  experience_level: 'beginner',
  interview_type: 'technical',
  difficulty: 'easy',
  duration: 10,
  mode: 'text',
  status: 'in_progress',
  started_at: '2026-12-14T10:00:00',
  completed_at: null,
}

function stubFetch(options: {
  loginStatus?: number
  loginDown?: boolean
  performanceStatus?: number
} = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${API}/health`) {
      return jsonResponse({ status: 'ok', llm_configured: true })
    }
    if (url === `${API}/api/auth/register`) return jsonResponse(USER, 201)
    if (url === `${API}/api/auth/login`) {
      if (options.loginDown) throw new Error('network down')
      return options.loginStatus === 401
        ? jsonResponse({ detail: 'Invalid email or password' }, 401)
        : jsonResponse({ access_token: 'token-123', token_type: 'bearer' })
    }
    if (url === `${API}/api/users/me`) return jsonResponse(USER)
    if (url === `${API}/api/interviews`) return jsonResponse([SESSION])
    if (url === `${API}/api/users/me/performance`) {
      return options.performanceStatus === 401
        ? jsonResponse({ detail: 'Invalid or expired token' }, 401)
        : jsonResponse({
            totals: { sessions: 0, completed: 0, in_progress: 0, answers: 0, evaluated: 0 },
            overall_average: null,
            topics: [],
            strong_topics: [],
            weak_topics: [],
            sessions: [],
          })
    }
    throw new Error(`unexpected request ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderApp(path: string) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

function fillSignIn(email = 'ada@example.com', password = 'correct-horse') {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
}

beforeEach(() => {
  resetHealthCache()
  useAuthStore.getState().signOut()
  window.localStorage.clear()
})

afterEach(() => {
  useAuthStore.getState().signOut()
  window.localStorage.clear()
  vi.unstubAllGlobals()
  window.history.pushState({}, '', '/')
})

describe('Login', () => {
  it('registers, stores the token, and shows the account in the header', async () => {
    stubFetch()
    renderApp('/login')

    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: USER.name } })
    fillSignIn()
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText(USER.name)).toBeInTheDocument()
    expect(window.localStorage.getItem('interviewsim.token')).toBe('token-123')
    expect(JSON.parse(window.localStorage.getItem('interviewsim.user') ?? '{}')).toMatchObject(
      { user_id: USER.user_id, email: USER.email },
    )
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })

  it('shows the error and stores nothing when credentials are wrong', async () => {
    stubFetch({ loginStatus: 401 })
    renderApp('/login')

    fillSignIn()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(window.localStorage.getItem('interviewsim.token')).toBeNull()
    expect(window.localStorage.getItem('interviewsim.user')).toBeNull()
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows the backend-down error and stores no token when login rejects', async () => {
    stubFetch({ loginDown: true })
    renderApp('/login')

    fillSignIn()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText('Could not sign you in. Is the backend running?'),
    ).toBeInTheDocument()
    expect(window.localStorage.getItem('interviewsim.token')).toBeNull()
    expect(window.localStorage.getItem('interviewsim.user')).toBeNull()
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows a Sign in link when anonymous', async () => {
    stubFetch()
    renderApp('/')

    const link = await screen.findByRole('link', { name: 'Sign in' })
    expect(link).toHaveAttribute('href', '/login')
  })

  it('logs out and clears the stored account', async () => {
    stubFetch()
    useAuthStore.getState().signIn('token-123', USER)
    renderApp('/')

    expect(await screen.findByText(USER.name)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(window.localStorage.getItem('interviewsim.token')).toBeNull()
    expect(window.localStorage.getItem('interviewsim.user')).toBeNull()
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('signs out when the signed-in performance request returns 401', async () => {
    stubFetch({ performanceStatus: 401 })
    useAuthStore.getState().signIn('token-123', USER)

    render(
      <MemoryRouter>
        <History />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Could not load your progress.')).toBeInTheDocument()
    expect(useAuthStore.getState().token).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
    expect(window.localStorage.getItem('interviewsim.token')).toBeNull()
    expect(window.localStorage.getItem('interviewsim.user')).toBeNull()
  })
})

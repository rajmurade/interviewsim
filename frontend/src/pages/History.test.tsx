import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { resetHealthCache } from '../hooks/useLlmConfigured'
import { History } from '../pages/History'
import { jsonResponse } from '../test/http'
import type { InterviewSession, Performance } from '../types/api'

const API = 'http://localhost:8000'

const PERFORMANCE: Performance = {
  totals: {
    sessions: 2,
    completed: 1,
    in_progress: 1,
    answers: 4,
    evaluated: 4,
  },
  overall_average: 6.0,
  topics: [
    { topic: 'python', answers: 2, avg: 8.0 },
    { topic: 'sql', answers: 2, avg: 4.0 },
  ],
  strong_topics: ['python'],
  weak_topics: ['sql'],
  sessions: [
    {
      session_id: 2,
      interview_type: 'technical',
      difficulty: 'hard',
      status: 'in_progress',
      date: '2026-12-14T05:14:12Z',
      answered: 2,
      planned: 5,
      evaluated: 2,
      average: 6.0,
    },
    {
      session_id: 1,
      interview_type: 'hr',
      difficulty: 'easy',
      status: 'completed',
      date: '2026-12-13T05:14:12Z',
      answered: 2,
      planned: 8,
      evaluated: 2,
      average: 6.0,
    },
  ],
}

const UNEVALUATED: Performance = {
  ...PERFORMANCE,
  overall_average: null,
  topics: [],
  strong_topics: [],
  weak_topics: [],
  totals: { ...PERFORMANCE.totals, evaluated: 0 },
  sessions: PERFORMANCE.sessions.map((session) => ({
    ...session,
    evaluated: 0,
    average: null,
  })),
}

const EMPTY: Performance = {
  totals: { sessions: 0, completed: 0, in_progress: 0, answers: 0, evaluated: 0 },
  overall_average: null,
  topics: [],
  strong_topics: [],
  weak_topics: [],
  sessions: [],
}

const APP_SESSION: InterviewSession = {
  session_id: 3,
  user_id: null,
  job_role: 'python',
  experience_level: 'beginner',
  interview_type: 'technical',
  difficulty: 'easy',
  duration: 10,
  mode: 'text',
  status: 'in_progress',
  started_at: '2026-01-01T10:00:00',
  completed_at: null,
}

function stubFetch(
  performance: Performance | null,
  options: { failPerformance?: boolean; sessions?: InterviewSession[] } = {},
) {
  const fetchMock = vi.fn(async (input: string) => {
    if (input === `${API}/health`) {
      return jsonResponse({ status: 'ok', llm_configured: true })
    }
    if (input === `${API}/api/performance`) {
      if (options.failPerformance || performance === null) {
        return jsonResponse({ detail: 'boom' }, 500)
      }
      return jsonResponse(performance)
    }
    if (input === `${API}/api/interviews`) {
      return jsonResponse(options.sessions ?? [])
    }
    throw new Error(`unexpected request ${input}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderHistory() {
  return render(
    <MemoryRouter>
      <History />
    </MemoryRouter>,
  )
}

function tile(label: string): HTMLElement {
  const node = screen.getByText(label).closest('div')
  if (node === null) throw new Error(`no tile for ${label}`)
  return node
}

beforeEach(() => {
  resetHealthCache()
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.pushState({}, '', '/')
})

describe('History', () => {
  it('renders summary tiles and topic bars from the aggregate', async () => {
    stubFetch(PERFORMANCE)

    renderHistory()

    expect(await screen.findByText('Your progress')).toBeInTheDocument()
    expect(within(tile('Interviews completed')).getByText('1')).toBeInTheDocument()
    expect(within(tile('Answers evaluated')).getByText('4')).toBeInTheDocument()
    expect(within(tile('Overall average')).getByText('6.0')).toBeInTheDocument()
    expect(within(tile('Weakest topic')).getByText('Sql')).toBeInTheDocument()

    const bar = screen.getByRole('progressbar', { name: 'Python average' })
    expect(bar).toHaveAttribute('aria-valuenow', '8')
    expect(bar.firstElementChild).toHaveStyle({ width: '80%' })

    expect(screen.getByText('Revise Sql: 2 answers averaging 4.0/10.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New Interview' })).toHaveAttribute(
      'href',
      '/setup',
    )
    expect(screen.getByRole('link', { name: /HR interview/ })).toHaveAttribute(
      'href',
      '/report/1',
    )
    expect(screen.getByRole('link', { name: /Technical interview/ })).toHaveAttribute(
      'href',
      '/interview/2',
    )
  })

  it('reads raw topic ids as prose in tiles, rows and practice lines', async () => {
    stubFetch({
      ...PERFORMANCE,
      topics: [
        { topic: 'oop', answers: 1, avg: 2.0 },
        { topic: 'apis', answers: 1, avg: 3.0 },
        { topic: 'problem_solving', answers: 1, avg: 4.0 },
      ],
      weak_topics: ['oop', 'apis'],
    })

    renderHistory()

    expect(await screen.findAllByText('OOP')).toHaveLength(2)
    expect(screen.getAllByText('APIs')).toHaveLength(1)
    expect(screen.getByText('Problem solving')).toBeInTheDocument()
    expect(screen.getByText(/^Revise OOP:/)).toBeInTheDocument()
    expect(screen.getByText(/^Revise APIs:/)).toBeInTheDocument()
  })

  it('keeps the empty averages and explains when nothing was evaluated', async () => {
    stubFetch(UNEVALUATED)

    renderHistory()

    expect(
      await screen.findByText(
        'No answers have been evaluated yet, so averages and topic scores are empty.',
      ),
    ).toBeInTheDocument()
    expect(within(tile('Overall average')).getByText('—')).toBeInTheDocument()
    expect(within(tile('Weakest topic')).getByText('—')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /interview/ })).toHaveLength(2)
    expect(screen.queryByText(/^\d+%$/)).not.toBeInTheDocument()
  })

  it('caps the list at eight and filters by status', async () => {
    const many: Performance = {
      ...PERFORMANCE,
      sessions: Array.from({ length: 10 }, (_, index) => ({
        ...PERFORMANCE.sessions[0],
        session_id: index + 1,
        status: index % 2 === 0 ? 'in_progress' : 'completed',
      })),
    }
    stubFetch(many)

    renderHistory()

    expect(await screen.findByText('All interviews')).toBeInTheDocument()
    const rows = () => screen.getAllByRole('link', { name: /Technical interview/ })
    expect(rows()).toHaveLength(8)

    fireEvent.click(screen.getByRole('button', { name: 'Show all 10' }))
    expect(rows()).toHaveLength(10)

    fireEvent.click(screen.getByRole('button', { name: 'Completed' }))
    expect(rows()).toHaveLength(5)
  })

  it('offers the start CTA when there are no sessions', async () => {
    stubFetch(EMPTY)

    renderHistory()

    expect(
      await screen.findByText('No interviews yet. Start one to see your progress.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start interview' })).toHaveAttribute(
      'href',
      '/setup',
    )
  })

  it('shows a load error when the aggregate cannot be fetched', async () => {
    stubFetch(PERFORMANCE, { failPerformance: true })

    renderHistory()

    expect(await screen.findByText('Could not load your progress.')).toBeInTheDocument()
  })

  it('asks signed-out visitors to sign in instead of showing a load error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (input === `${API}/health`) {
          return jsonResponse({ status: 'ok', llm_configured: true })
        }
        if (input === `${API}/api/performance`) {
          return jsonResponse({ detail: 'Authentication required' }, 401)
        }
        throw new Error(`unexpected request ${input}`)
      }),
    )

    renderHistory()

    expect(await screen.findByText('Sign in to see your interviews.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login?next=/history',
    )
    expect(screen.queryByText('Could not load your progress.')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Start interview' })).not.toBeInTheDocument()
  })

  it('shows the marketing nav on Home and not on app pages', async () => {
    stubFetch(PERFORMANCE, { sessions: [APP_SESSION] })
    window.history.pushState({}, '', '/')
    const view = render(<App />)

    expect(await screen.findByRole('link', { name: 'Features' })).toHaveAttribute(
      'href',
      '/#features',
    )
    expect(screen.getByRole('link', { name: 'How It Works' })).toHaveAttribute(
      'href',
      '/#how-it-works',
    )
    expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute(
      'href',
      '/#pricing',
    )
    expect(screen.getByRole('link', { name: 'Get Started' })).toHaveAttribute(
      'href',
      '/setup',
    )
    expect(screen.queryByRole('link', { name: 'History' })).not.toBeInTheDocument()
    view.unmount()

    resetHealthCache()
    stubFetch(PERFORMANCE)
    window.history.pushState({}, '', '/history')
    render(<App />)

    expect(await screen.findByText('Your progress')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Get Started' })).not.toBeInTheDocument()
  })
})

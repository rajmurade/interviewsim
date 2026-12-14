import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Home } from '../pages/Home'
import { resetHealthCache } from '../hooks/useLlmConfigured'
import { jsonResponse } from '../test/http'
import type { InterviewSession, Report } from '../types/api'

const API = 'http://localhost:8000'

const IN_PROGRESS: InterviewSession = {
  session_id: 7,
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

const COMPLETED: InterviewSession = {
  ...IN_PROGRESS,
  session_id: 8,
  status: 'completed',
  completed_at: '2026-01-01T10:05:00',
}

const REPORT: Report = {
  overall: {
    total_score: 0,
    questions_answered: 3,
    questions_evaluated: 0,
    questions_planned: 5,
    completed: false,
    summary: 'No answers have been evaluated yet.',
  },
  technical: { correctness: 0, conceptual_understanding: 0, problem_solving: 0 },
  communication: { communication: 0 },
  topic_analysis: { details: [], strong: [], needs_revision: [] },
  answer_level: [],
  recommended_practice: [],
  disclaimer: 'Practice feedback only.',
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/interview/:sessionId" element={<div>live interview route</div>} />
        <Route path="/setup" element={<div>setup route</div>} />
        <Route path="/report/:sessionId" element={<div>report route</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

function homeFetch(
  sessions: InterviewSession[],
  llmConfigured = true,
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async (input: string) => {
    if (input === `${API}/health`) {
      return jsonResponse({ status: 'ok', llm_configured: llmConfigured })
    }
    if (input === `${API}/api/interviews`) return jsonResponse(sessions)
    if (input === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
    throw new Error(`unexpected request ${input}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  resetHealthCache()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Home', () => {
  it('offers only the start CTA when there are no sessions', async () => {
    const fetchMock = homeFetch([])

    renderHome()

    expect(screen.getByRole('link', { name: 'Start interview' })).toBeInTheDocument()
    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        `${API}/api/interviews`,
        expect.anything(),
      ),
    )
    expect(screen.queryByText('Continue interview')).not.toBeInTheDocument()
    expect(screen.queryByText('Recent interviews')).not.toBeInTheDocument()
  })

  it('shows the newest in-progress session with progress and continues it', async () => {
    homeFetch([IN_PROGRESS, COMPLETED])

    renderHome()

    expect(await screen.findByText('3 of 5 answered')).toBeInTheDocument()
    const card = screen.getByRole('region', { name: 'Continue interview' })
    expect(within(card).getByText('Technical interview · Easy')).toBeInTheDocument()
    const continueLink = within(card).getByRole('link', { name: 'Continue interview' })
    expect(continueLink).toHaveAttribute('href', '/interview/7')
    expect(screen.getByRole('link', { name: 'Start new interview' })).toHaveAttribute(
      'href',
      '/setup',
    )

    fireEvent.click(continueLink)
    expect(await screen.findByText('live interview route')).toBeInTheDocument()
  })

  it('lists a completed session with a working report link', async () => {
    homeFetch([COMPLETED])

    renderHome()

    expect(await screen.findByText('Recent interviews')).toBeInTheDocument()
    const reportLink = screen.getByRole('link', { name: 'Report' })
    expect(reportLink).toHaveAttribute('href', '/report/8')
    expect(screen.queryByRole('link', { name: 'Continue interview' })).not.toBeInTheDocument()
  })

  it('shows the offline banner only when the LLM is not configured', async () => {
    homeFetch([], false)
    const view = renderHome()

    expect(
      await screen.findByText(/AI evaluation is offline\. Answers are saved/),
    ).toBeInTheDocument()
    view.unmount()

    resetHealthCache()
    homeFetch([], true)
    renderHome()

    await vi.waitFor(() => expect(screen.queryByText(/AI evaluation is offline/)).not.toBeInTheDocument())
    expect(screen.getByRole('link', { name: 'Start interview' })).toBeInTheDocument()
  })

  it('shows the load error and still starts an interview when listing fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (input === `${API}/health`) {
          return jsonResponse({ status: 'ok', llm_configured: true })
        }
        if (input === `${API}/api/interviews`) throw new Error('network down')
        throw new Error(`unexpected request ${input}`)
      }),
    )

    renderHome()

    expect(await screen.findByText('Could not load your interviews.')).toBeInTheDocument()
    const start = screen.getByRole('link', { name: 'Start interview' })
    fireEvent.click(start)
    expect(await screen.findByText('setup route')).toBeInTheDocument()
  })

  it('asks signed-out visitors to sign in instead of showing a load error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (input === `${API}/health`) {
          return jsonResponse({ status: 'ok', llm_configured: true })
        }
        if (input === `${API}/api/interviews`) {
          return jsonResponse({ detail: 'Authentication required' }, 401)
        }
        throw new Error(`unexpected request ${input}`)
      }),
    )

    renderHome()

    expect(await screen.findByText('Sign in to see your interviews.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login?next=/',
    )
    expect(screen.queryByRole('link', { name: 'Start interview' })).not.toBeInTheDocument()
    expect(screen.queryByText('Could not load your interviews.')).not.toBeInTheDocument()
  })
})

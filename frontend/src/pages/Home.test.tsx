import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Home } from '../pages/Home'
import { resetHealthCache } from '../hooks/useLlmConfigured'
import { jsonResponse } from '../test/http'
import type { InterviewSession } from '../types/api'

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

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/interview/:sessionId" element={<div>live interview route</div>} />
        <Route path="/setup" element={<div>setup route</div>} />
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
  it('renders the hero, highlight strip, and real anchor sections', async () => {
    homeFetch([])

    renderHome()

    expect(
      screen.getByRole('heading', { level: 1, name: /InterviewSim/ }),
    ).toBeInTheDocument()
    expect(screen.getByText('Practice. Improve. Get Hired.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start Your Interview' })).toHaveAttribute(
      'href',
      '/setup',
    )
    expect(screen.getByText('Real-time Voice & Text')).toBeInTheDocument()
    expect(screen.getByText('FAANG L3-L7 Rubrics')).toBeInTheDocument()
    expect(screen.getByText('Instant AI Feedback')).toBeInTheDocument()
    expect(screen.getByText('Deep Performance Analytics')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Free Tier' })).toBeInTheDocument()
    for (const id of ['features', 'how-it-works', 'pricing']) {
      expect(document.getElementById(id)).not.toBeNull()
    }
    expect(screen.queryByText('Recent interviews')).not.toBeInTheDocument()
    expect(screen.queryByText('Continue interview')).not.toBeInTheDocument()
  })

  it('navigates to setup from the primary call to action', async () => {
    homeFetch([])

    renderHome()

    fireEvent.click(screen.getByRole('link', { name: 'Start Your Interview' }))
    expect(await screen.findByText('setup route')).toBeInTheDocument()
  })

  it('shows a quiet resume link when a session is in progress', async () => {
    homeFetch([IN_PROGRESS, COMPLETED])

    renderHome()

    const continueLink = await screen.findByRole('link', {
      name: 'Continue your last interview',
    })
    expect(continueLink).toHaveAttribute('href', '/interview/7')

    fireEvent.click(continueLink)
    expect(await screen.findByText('live interview route')).toBeInTheDocument()
  })

  it('does not offer a resume link for completed sessions only', async () => {
    homeFetch([COMPLETED])

    renderHome()

    await vi.waitFor(() =>
      expect(screen.queryByText('Continue your last interview')).not.toBeInTheDocument(),
    )
  })

  it('falls back to a marked navy panel when the portrait cannot load', async () => {
    homeFetch([])

    renderHome()

    fireEvent.error(screen.getByRole('img', { name: 'Virtual interviewer' }))

    expect(
      await screen.findByText('Your interviewer will appear here.'),
    ).toBeInTheDocument()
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

    await vi.waitFor(() =>
      expect(screen.queryByText(/AI evaluation is offline/)).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('link', { name: 'Start Your Interview' })).toBeInTheDocument()
  })

  it('keeps the landing page usable when listing sessions is unauthorized', async () => {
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

    expect(screen.getByRole('link', { name: 'Start Your Interview' })).toHaveAttribute(
      'href',
      '/setup',
    )
    await vi.waitFor(() =>
      expect(screen.queryByText('Continue your last interview')).not.toBeInTheDocument(),
    )
  })
})

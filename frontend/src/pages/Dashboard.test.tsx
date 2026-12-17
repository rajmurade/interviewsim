import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Dashboard } from '../pages/Dashboard'
import { useAuthStore } from '../stores/authStore'
import { jsonResponse } from '../test/http'
import type { InterviewSession, Performance, PerformanceSession } from '../types/api'

const API = 'http://localhost:8000'

function performanceSession(
  overrides: Partial<PerformanceSession> & Pick<PerformanceSession, 'session_id'>,
): PerformanceSession {
  return {
    interview_type: 'technical',
    difficulty: 'easy',
    status: 'completed',
    date: '2026-12-14T10:00:00Z',
    answered: 1,
    planned: 5,
    evaluated: 1,
    average: 5.0,
    ...overrides,
  }
}

const SESSION_ONE: InterviewSession = {
  session_id: 1,
  user_id: null,
  job_role: 'python',
  experience_level: 'beginner',
  interview_type: 'technical',
  difficulty: 'easy',
  duration: 10,
  mode: 'text',
  status: 'completed',
  started_at: '2026-12-13T10:00:00',
  completed_at: '2026-12-13T10:20:00',
}

const SESSION_TWO: InterviewSession = {
  ...SESSION_ONE,
  session_id: 2,
  started_at: '2026-12-14T10:00:00',
  completed_at: '2026-12-14T10:20:00',
}

function performanceOf(sessions: PerformanceSession[], overall: number | null): Performance {
  return {
    totals: {
      sessions: sessions.length,
      completed: sessions.length,
      in_progress: 0,
      answers: sessions.length,
      evaluated: sessions.filter((session) => session.average !== null).length,
    },
    overall_average: overall,
    topics: [{ topic: 'sql', answers: 2, avg: 5.0 }],
    strong_topics: [],
    weak_topics: ['sql'],
    sessions,
  }
}

function stubFetch(performance: Performance, sessions: InterviewSession[] = []) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      if (input === `${API}/api/performance`) return jsonResponse(performance)
      if (input === `${API}/api/interviews`) return jsonResponse(sessions)
      throw new Error(`unexpected request ${input}`)
    }),
  )
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  )
}

function statCard(label: string): HTMLElement {
  const value = screen.getByText(label).parentElement?.parentElement
  if (!value) throw new Error(`no stat card for ${label}`)
  return value
}

beforeEach(() => {
  useAuthStore.getState().signOut()
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe('Dashboard', () => {
  it('shows the percentage-point improvement between the last two evaluated sessions', async () => {
    stubFetch(
      performanceOf(
        [
          performanceSession({ session_id: 2, average: 6.0 }),
          performanceSession({ session_id: 1, average: 4.0, date: '2026-12-13T10:00:00Z' }),
        ],
        5.0,
      ),
      [SESSION_TWO, SESSION_ONE],
    )

    renderDashboard()

    expect(await screen.findByText('+20%')).toBeInTheDocument()
    expect(within(statCard('Overall Score')).getByText('50%')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Average score per interview' })).toBeInTheDocument()
    expect(screen.getByText('Great Progress!')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Python Developer/ })[0]).toHaveAttribute(
      'href',
      '/report/2',
    )
  })

  it('renders a dash and the empty trend when only one session is evaluated', async () => {
    stubFetch(
      performanceOf([performanceSession({ session_id: 1, average: 5.0 })], 5.0),
      [SESSION_ONE],
    )

    renderDashboard()

    await vi.waitFor(() =>
      expect(within(statCard('Overall Score')).getByText('50%')).toBeInTheDocument(),
    )
    expect(within(statCard('Improvement Trend')).getByText('—')).toBeInTheDocument()
    expect(
      screen.getByText('Two evaluated interviews unlock your trend.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('img', { name: 'Average score per interview' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Great Progress!')).not.toBeInTheDocument()
  })

  it('hides the progress card and practice button when nothing is evaluated', async () => {
    const empty = performanceOf(
      [performanceSession({ session_id: 1, average: null, evaluated: 0 })],
      null,
    )
    stubFetch({ ...empty, topics: [], weak_topics: [] }, [SESSION_ONE])

    renderDashboard()

    expect(
      await screen.findByText('Finish an interview to see what to practise next.'),
    ).toBeInTheDocument()
    expect(within(statCard('Overall Score')).getByText('—')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Start Practice' })).not.toBeInTheDocument()
    expect(screen.queryByText('Great Progress!')).not.toBeInTheDocument()
    expect(
      screen.getByText('Two evaluated interviews unlock your trend.'),
    ).toBeInTheDocument()
  })
})

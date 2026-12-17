import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Performance } from '../pages/Performance'
import { useAuthStore } from '../stores/authStore'
import { jsonResponse } from '../test/http'
import type { Performance as PerformanceData, Report } from '../types/api'

const API = 'http://localhost:8000'

const REPORT: Report = {
  overall: {
    total_score: 7.6,
    questions_answered: 2,
    questions_evaluated: 2,
    questions_planned: 5,
    completed: false,
    summary: 'Summary.',
  },
  technical: { correctness: 7.5, conceptual_understanding: 7.0, problem_solving: 8.0 },
  communication: { communication: 9.0 },
  topic_analysis: { details: [], strong: [], needs_revision: [] },
  answer_level: [
    {
      question_text: 'Q1',
      response_text: 'A1',
      feedback: 'Good.',
      missing_concepts: [],
      next_action: null,
      scores: {
        correctness: 8,
        understanding: 7,
        completeness: 6,
        reasoning: 8,
        practical_application: 5,
        communication: 9,
      },
    },
    {
      question_text: 'Q2',
      response_text: 'A2',
      feedback: 'Good.',
      missing_concepts: [],
      next_action: null,
      scores: {
        correctness: 7,
        understanding: 7,
        completeness: 8,
        reasoning: 8,
        practical_application: 9,
        communication: 9,
      },
    },
  ],
  recommended_practice: [],
  disclaimer: 'Practice feedback only.',
}

const PERFORMANCE: PerformanceData = {
  totals: { sessions: 1, completed: 0, in_progress: 1, answers: 2, evaluated: 2 },
  overall_average: 7.6,
  topics: [
    { topic: 'python', answers: 3, avg: 8.0 },
    { topic: 'sql', answers: 2, avg: 4.0 },
  ],
  strong_topics: ['python'],
  weak_topics: ['sql'],
  sessions: [
    {
      session_id: 22,
      interview_type: 'technical',
      difficulty: 'adaptive',
      status: 'in_progress',
      date: '2026-12-15T12:39:24Z',
      answered: 2,
      planned: 5,
      evaluated: 2,
      average: 7.6,
    },
  ],
}

const UNEVALUATED: PerformanceData = {
  totals: { sessions: 1, completed: 0, in_progress: 1, answers: 1, evaluated: 0 },
  overall_average: null,
  topics: [],
  strong_topics: [],
  weak_topics: [],
  sessions: [{ ...PERFORMANCE.sessions[0], evaluated: 0, average: null }],
}

function stubFetch(performance: PerformanceData, options: { failReport?: boolean } = {}) {
  const fetchMock = vi.fn(async (input: string) => {
    if (input === `${API}/api/performance`) {
      return jsonResponse(performance)
    }
    if (input === `${API}/api/interviews/22/report`) {
      if (options.failReport) return jsonResponse({ detail: 'boom' }, 500)
      return jsonResponse(REPORT)
    }
    throw new Error(`unexpected request ${input}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderPerformance() {
  return render(
    <MemoryRouter>
      <Performance />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useAuthStore.getState().signOut()
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe('Performance', () => {
  it('aggregates the six report dimensions and lists weakest/strongest topics', async () => {
    stubFetch(PERFORMANCE)

    renderPerformance()

    const chart = await screen.findByRole('img', { name: /Average dimension scores/ })
    expect(chart).toHaveAccessibleName(/Technical Knowledge 75%/)
    expect(chart).toHaveAccessibleName(/Problem Solving 80%/)
    expect(chart).toHaveAccessibleName(/Communication 90%/)
    expect(chart).toHaveAccessibleName(/Conceptual Understanding 70%/)
    expect(chart).toHaveAccessibleName(/Completeness 70%/)
    expect(chart).toHaveAccessibleName(/Practical Application 70%/)

    expect(screen.getByText('Weakest Topics')).toBeInTheDocument()
    expect(screen.getByText('Strongest Topics')).toBeInTheDocument()
    expect(screen.getByText('Sql')).toBeInTheDocument()
    const weakBar = screen.getByRole('progressbar', { name: 'Sql average' })
    expect(weakBar).toHaveAttribute('aria-valuenow', '4')
    expect(screen.getByRole('progressbar', { name: 'Python average' })).toHaveAttribute(
      'aria-valuenow',
      '8',
    )
    expect(
      screen.getByText('Two evaluated interviews unlock your trend.'),
    ).toBeInTheDocument()
  })

  it('shows neutral empty states when nothing is evaluated', async () => {
    const fetchMock = stubFetch(UNEVALUATED)

    renderPerformance()

    expect(
      await screen.findByText('No dimension scores yet.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'No topics evaluated yet. Finish an interview to see how each topic scored.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('stays empty instead of breaking when a session report fails to load', async () => {
    stubFetch(PERFORMANCE, { failReport: true })

    renderPerformance()

    expect(await screen.findByText('No dimension scores yet.')).toBeInTheDocument()
    expect(screen.getByText('Sql')).toBeInTheDocument()
  })
})

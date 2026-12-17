import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { InterviewReport } from '../pages/InterviewReport'
import { jsonResponse } from '../test/http'
import type { Report } from '../types/api'

const API = 'http://localhost:8000'

const ZERO_REPORT: Report = {
  overall: {
    total_score: 0,
    questions_answered: 0,
    questions_evaluated: 0,
    questions_planned: 10,
    completed: false,
    summary: 'No answers have been evaluated yet.',
  },
  technical: { correctness: 0, conceptual_understanding: 0, problem_solving: 0 },
  communication: { communication: 0 },
  topic_analysis: { details: [], strong: [], needs_revision: [] },
  answer_level: [],
  recommended_practice: ['Answer 10 more planned question(s) to complete the interview.'],
  disclaimer:
    'This report is practice feedback based on this session only, not a prediction of hiring success.',
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('InterviewReport', () => {
  it('renders the zero-evaluation state and the API disclaimer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (input === `${API}/health`) {
          return jsonResponse({ status: 'ok', llm_configured: true })
        }
        if (input === `${API}/api/interviews/7/report`) {
          return jsonResponse(ZERO_REPORT)
        }
        throw new Error(`unexpected request ${input}`)
      }),
    )

    render(
      <MemoryRouter initialEntries={['/report/7']}>
        <Routes>
          <Route path="/report/:sessionId" element={<InterviewReport />} />
        </Routes>
      </MemoryRouter>,
    )

    const emptyStates = await screen.findAllByText('No answers evaluated yet.')
    expect(emptyStates).toHaveLength(2)
    expect(screen.getByText(ZERO_REPORT.disclaimer)).toBeInTheDocument()
  })

  it('colours the overall ring to match the score status', async () => {
    const review: Report = {
      ...ZERO_REPORT,
      overall: {
        ...ZERO_REPORT.overall,
        total_score: 7.7,
        questions_answered: 4,
        questions_evaluated: 4,
        summary: 'You answered 4 of 5 planned questions so far.',
      },
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (input === `${API}/health`) {
          return jsonResponse({ status: 'ok', llm_configured: true })
        }
        if (input === `${API}/api/interviews/7/report`) {
          return jsonResponse(review)
        }
        throw new Error(`unexpected request ${input}`)
      }),
    )

    const { container } = render(
      <MemoryRouter initialEntries={['/report/7']}>
        <Routes>
          <Route path="/report/:sessionId" element={<InterviewReport />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('77% Review')).toBeInTheDocument()
    expect(container.querySelector('circle[stroke="#F59E0B"]')).not.toBeNull()
  })

  it('explains that saved answers wait for evaluation when none were scored', async () => {
    const unevaluated: Report = {
      ...ZERO_REPORT,
      overall: {
        ...ZERO_REPORT.overall,
        questions_answered: 2,
        summary: 'No answers have been evaluated yet.',
      },
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (input === `${API}/health`) {
          return jsonResponse({ status: 'ok', llm_configured: true })
        }
        if (input === `${API}/api/interviews/7/report`) {
          return jsonResponse(unevaluated)
        }
        throw new Error(`unexpected request ${input}`)
      }),
    )

    render(
      <MemoryRouter initialEntries={['/report/7']}>
        <Routes>
          <Route path="/report/:sessionId" element={<InterviewReport />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByText(
        'Your answers are saved. Scores and insights appear here once evaluation succeeds.',
      ),
    ).toBeInTheDocument()
  })

  it('shows the load error and recovers when Retry is pressed', async () => {
    let reportCalls = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        if (input === `${API}/health`) {
          return jsonResponse({ status: 'ok', llm_configured: true })
        }
        if (input === `${API}/api/interviews/7/report`) {
          reportCalls += 1
          if (reportCalls === 1) throw new Error('network down')
          return jsonResponse(ZERO_REPORT)
        }
        throw new Error(`unexpected request ${input}`)
      }),
    )

    render(
      <MemoryRouter initialEntries={['/report/7']}>
        <Routes>
          <Route path="/report/:sessionId" element={<InterviewReport />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Could not load the report.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    const emptyStates = await screen.findAllByText('No answers evaluated yet.')
    expect(emptyStates).toHaveLength(2)
    expect(reportCalls).toBe(2)
  })
})

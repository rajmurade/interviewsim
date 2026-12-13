import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LiveInterview } from '../pages/LiveInterview'
import { useInterviewStore } from '../stores/interviewStore'
import { jsonResponse } from '../test/http'
import type { InterviewSession, QuestionPublic, Report } from '../types/api'

const API = 'http://localhost:8000'

const SESSION: InterviewSession = {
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

const QUESTION_1: QuestionPublic = {
  question_id: 1,
  question_text: 'What is the difference between a list and a tuple?',
  topic: 'fundamentals',
  difficulty: 'easy',
  category: 'python',
}

const QUESTION_2: QuestionPublic = {
  question_id: 2,
  question_text: 'What is a Python decorator?',
  topic: 'oop',
  difficulty: 'medium',
  category: 'python',
}

const REPORT: Report = {
  overall: {
    total_score: 0,
    questions_answered: 0,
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

function renderLive() {
  render(
    <MemoryRouter initialEntries={['/interview/7']}>
      <Routes>
        <Route path="/interview/:sessionId" element={<LiveInterview />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useInterviewStore.getState().reset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('LiveInterview', () => {
  it('continues to the next question when evaluation returns 503', async () => {
    let questionCalls = 0
    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      const url = input
      const method = init?.method ?? 'GET'
      if (url === `${API}/api/interviews/7` && method === 'GET') {
        return jsonResponse(SESSION)
      }
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) {
        return jsonResponse({ response_id: 11 })
      }
      if (url === `${API}/api/responses/11/evaluate`) {
        return jsonResponse({ detail: 'LLM is not configured' }, 503)
      }
      throw new Error(`unexpected request ${method} ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(
      await screen.findByText('Evaluation unavailable — your answer is still saved.'),
    ).toBeInTheDocument()
    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      `${API}/api/responses/11/evaluate`,
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows the completion panel and report link on 409', async () => {
    let sessionCalls = 0
    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      const url = input
      const method = init?.method ?? 'GET'
      if (url === `${API}/api/interviews/7` && method === 'GET') {
        sessionCalls += 1
        return jsonResponse(
          sessionCalls === 1
            ? SESSION
            : { ...SESSION, status: 'completed', completed_at: '2026-01-01T10:05:00' },
        )
      }
      if (url === `${API}/api/interviews/7/current-question`) {
        return jsonResponse(
          { detail: 'Session completed: no questions left for this session' },
          409,
        )
      }
      if (url === `${API}/api/interviews/7/report`) {
        return jsonResponse({ ...REPORT, overall: { ...REPORT.overall, completed: true } })
      }
      throw new Error(`unexpected request ${method} ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText('Interview complete')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View report' })).toHaveAttribute(
      'href',
      '/report/7',
    )
  })
})

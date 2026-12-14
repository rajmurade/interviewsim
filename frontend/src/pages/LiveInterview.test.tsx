import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LiveInterview } from '../pages/LiveInterview'
import { useInterviewStore } from '../stores/interviewStore'
import { jsonResponse } from '../test/http'
import type {
  Evaluation,
  InterviewSession,
  QuestionPublic,
  Report,
} from '../types/api'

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
  return render(
    <MemoryRouter initialEntries={['/interview/7']}>
      <Routes>
        <Route path="/interview/:sessionId" element={<LiveInterview />} />
      </Routes>
    </MemoryRouter>,
  )
}

function liveFetch(
  route: (url: string, method: string) => Response | null,
) {
  return vi.fn(async (input: string, init?: RequestInit) => {
    const url = input
    const method = init?.method ?? 'GET'
    if (url === `${API}/health`) {
      return jsonResponse({ status: 'ok', llm_configured: true })
    }
    if (url === '/avatars/interviewer.vrm') return jsonResponse({}, 404)
    const handled = route(url, method)
    if (handled) return handled
    throw new Error(`unexpected request ${method} ${url}`)
  })
}

const EVALUATION: Evaluation = {
  evaluation_id: 1,
  response_id: 11,
  correctness_score: 8,
  understanding_score: 7,
  completeness_score: 6,
  reasoning_score: 7,
  practical_application_score: 5,
  communication_score: 9,
  correct_concepts: ['mutable'],
  missing_concepts: ['hashing'],
  incorrect_claims: [],
  understanding_level: 'good',
  next_action: 'continue',
  follow_up_question: null,
  feedback: 'Clear distinction between mutability and identity.',
}

interface SpeechStub {
  spoken: string[]
  cancel: ReturnType<typeof vi.fn>
}

function stubSpeech(): SpeechStub {
  const spoken: string[] = []
  const cancel = vi.fn()
  let active: { onerror?: (event: SpeechSynthesisErrorEvent) => void } | null = null

  class FakeUtterance {
    text: string
    rate = 1
    voice: SpeechSynthesisVoice | null = null
    onend: (() => void) | null = null
    onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
    constructor(text: string) {
      this.text = text
    }
  }

  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [{ lang: 'en-GB', name: 'Test voice' }],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    speak: (utterance: { text: string; onerror?: (event: SpeechSynthesisErrorEvent) => void }) => {
      spoken.push(utterance.text)
      active = utterance
    },
    cancel: () => {
      cancel()
      active?.onerror?.({ error: 'canceled' } as SpeechSynthesisErrorEvent)
    },
  })

  return { spoken, cancel }
}

beforeEach(() => {
  useInterviewStore.getState().reset()
  localStorage.clear()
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
      if (url === `${API}/health`) {
        return jsonResponse({ status: 'ok', llm_configured: true })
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
      if (url === `${API}/health`) {
        return jsonResponse({ status: 'ok', llm_configured: true })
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

  it('shows the evaluation panel when evaluation succeeds', async () => {
    const fetchMock = liveFetch((url, method) => {
      if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(SESSION)
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) return jsonResponse(QUESTION_1)
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(EVALUATION.feedback)).toBeInTheDocument()
    expect(screen.getByText('Correctness')).toBeInTheDocument()
    expect(screen.getByText('8.0')).toBeInTheDocument()
    expect(screen.getByText('Missing concepts: hashing')).toBeInTheDocument()
  })

  it('keeps the question if evaluation fails with an unexpected error', async () => {
    let questionCalls = 0
    const fetchMock = liveFetch((url, method) => {
      if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(SESSION)
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) {
        return jsonResponse({ detail: 'Evaluator crashed' }, 500)
      }
      return null
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    expect(
      screen.getByText('Evaluation unavailable — your answer is still saved.'),
    ).toBeInTheDocument()
  })

  it('does not speak the question when muted', async () => {
    localStorage.setItem('interviewsim.muted', 'true')
    const speech = stubSpeech()
    vi.stubGlobal(
      'fetch',
      liveFetch((url) => {
        if (url === `${API}/api/interviews/7`) return jsonResponse(SESSION)
        if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
        if (url === `${API}/api/interviews/7/current-question`) return jsonResponse(QUESTION_1)
        return null
      }),
    )

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unmute interviewer' })).toBeInTheDocument()
    expect(speech.spoken).toHaveLength(0)
  })

  it('cancels speech when the screen unmounts mid-sentence', async () => {
    const speech = stubSpeech()
    vi.stubGlobal(
      'fetch',
      liveFetch((url) => {
        if (url === `${API}/api/interviews/7`) return jsonResponse(SESSION)
        if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
        if (url === `${API}/api/interviews/7/current-question`) return jsonResponse(QUESTION_1)
        return null
      }),
    )

    const view = renderLive()

    await vi.waitFor(() => expect(speech.spoken).toEqual([QUESTION_1.question_text]))
    view.unmount()

    expect(speech.cancel).toHaveBeenCalled()
  })

  it('recovers from a stale submit by showing the server’s current question', async () => {
    let questionCalls = 0
    const fetchMock = liveFetch((url, method) => {
      if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(SESSION)
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) {
        return jsonResponse(
          { detail: 'Question is not the current question for this session' },
          409,
        )
      }
      return null
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    expect(
      screen.getByText('That question was already answered — here is the current question.'),
    ).toBeInTheDocument()
    const questionFetches = fetchMock.mock.calls.filter(
      ([input]) => input === `${API}/api/interviews/7/current-question`,
    )
    expect(questionFetches).toHaveLength(2)
  })
})

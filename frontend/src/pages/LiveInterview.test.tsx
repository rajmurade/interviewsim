import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

const VOICE_SESSION: InterviewSession = { ...SESSION, mode: 'voice' }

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
  interviewer_reply:
    'You made the mutability difference very clear. Let me push on that a little.',
  topic: 'fundamentals',
}

interface SpeechStub {
  spoken: string[]
  cancel: ReturnType<typeof vi.fn>
  finish: () => void
  fail: (reason: string) => void
}

function stubSpeech(): SpeechStub {
  const spoken: string[] = []
  const cancel = vi.fn()
  let active: {
    onend?: (() => void) | null
    onerror?: (event: SpeechSynthesisErrorEvent) => void
  } | null = null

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
    speak: (utterance: {
      text: string
      onend?: () => void
      onerror?: (event: SpeechSynthesisErrorEvent) => void
    }) => {
      spoken.push(utterance.text)
      active = utterance
    },
    cancel: () => {
      cancel()
      active?.onerror?.({ error: 'canceled' } as SpeechSynthesisErrorEvent)
    },
  })

  return {
    spoken,
    cancel,
    finish: () => active?.onend?.(),
    fail: (reason: string) =>
      active?.onerror?.({ error: reason } as SpeechSynthesisErrorEvent),
  }
}

interface StubSpeechResult {
  isFinal: boolean
  length: number
  [index: number]: { transcript: string }
}

interface StubSpeechEvent {
  resultIndex: number
  results: { length: number } & Record<number, StubSpeechResult>
}

interface FakeRecognition {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  onresult: ((event: StubSpeechEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  abort: ReturnType<typeof vi.fn>
}

function stubRecognition(): FakeRecognition[] {
  const instances: FakeRecognition[] = []

  class Recognition implements FakeRecognition {
    continuous = false
    interimResults = false
    lang = ''
    maxAlternatives = 0
    onresult: ((event: StubSpeechEvent) => void) | null = null
    onerror: ((event: { error: string }) => void) | null = null
    onend: (() => void) | null = null
    start = vi.fn()
    stop = vi.fn()
    abort = vi.fn()
    constructor() {
      instances.push(this)
    }
  }

  vi.stubGlobal('SpeechRecognition', Recognition)
  return instances
}

function speechResults(final: string | null, interim: string | null): StubSpeechEvent {
  const results: StubSpeechResult[] = []
  if (final !== null) results.push({ isFinal: true, length: 1, 0: { transcript: final } })
  if (interim !== null) {
    results.push({ isFinal: false, length: 1, 0: { transcript: interim } })
  }
  const keyed: Record<number, StubSpeechResult> = {}
  results.forEach((result, index) => {
    keyed[index] = result
  })
  return { resultIndex: 0, results: { length: results.length, ...keyed } }
}

function voiceFetch(
  extra: (url: string, method: string) => Response | null = () => null,
) {
  return liveFetch((url, method) => {
    const handled = extra(url, method)
    if (handled) return handled
    if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(VOICE_SESSION)
    if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
    if (url === `${API}/api/interviews/7/current-question`) return jsonResponse(QUESTION_1)
    return null
  })
}

beforeEach(() => {
  useInterviewStore.getState().reset()
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('LiveInterview', () => {
  it('holds the clock at the time budget once a session has overrun', async () => {
    const hourAgo = new Date(Date.now() - 3_600_000).toISOString()
    vi.stubGlobal(
      'fetch',
      liveFetch((url, method) => {
        if (url === `${API}/api/interviews/7` && method === 'GET') {
          return jsonResponse({ ...SESSION, started_at: hourAgo })
        }
        if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
        if (url === `${API}/api/interviews/7/current-question`) return jsonResponse(QUESTION_1)
        return null
      }),
    )

    renderLive()

    expect(await screen.findByText(/10:00 \/ 10:00/)).toBeInTheDocument()
  })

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
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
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
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(EVALUATION.feedback)).toBeInTheDocument()
    expect(screen.getByText('Feedback on question 1')).toBeInTheDocument()
    expect(screen.getByText('70% Review')).toBeInTheDocument()
    expect(
      screen.getAllByText('Technical interview · Beginner (L3) · easy').length,
    ).toBeGreaterThan(0)
    expect(screen.getByText('Correctness')).toBeInTheDocument()
    expect(screen.getByText('80%')).toBeInTheDocument()
    expect(screen.getByText("Your answer didn't mention: hashing.")).toBeInTheDocument()
  })

  it('advances to the next question when evaluation fails with an unexpected error', async () => {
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
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    expect(
      screen.getByText('Evaluation unavailable — your answer is still saved.'),
    ).toBeInTheDocument()
  })

  it('keeps the answer and allows a retry when the submit request rejects', async () => {
    let submitCalls = 0
    const fetchMock = liveFetch((url, method) => {
      if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(SESSION)
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) return jsonResponse(QUESTION_1)
      if (url === `${API}/api/interviews/7/responses`) {
        submitCalls += 1
        if (submitCalls === 1) throw new Error('network down')
        return jsonResponse({ response_id: 11 })
      }
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText('Could not submit the answer.')).toBeInTheDocument()
    expect(screen.getByLabelText(/Or type your answer/)).toHaveValue(
      'A list is mutable; a tuple is immutable.',
    )
    expect(screen.getByRole('button', { name: 'Submit answer' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(EVALUATION.feedback)).toBeInTheDocument()
    expect(submitCalls).toBe(2)
    expect(screen.getByLabelText(/Or type your answer/)).toHaveValue('')
  })

  it('serves the next question when the evaluation request rejects', async () => {
    let questionCalls = 0
    const fetchMock = liveFetch((url, method) => {
      if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(SESSION)
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) throw new Error('network down')
      return null
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(
      await screen.findByText('Evaluation unavailable — your answer is still saved.'),
    ).toBeInTheDocument()
    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
  })

  it('asks signed-out visitors to sign in to open the interview', async () => {
    vi.stubGlobal(
      'fetch',
      liveFetch((url, method) => {
        if (url === `${API}/health`) return jsonResponse({ status: 'ok', llm_configured: true })
        if (url === `${API}/api/interviews/7` && method === 'GET') {
          return jsonResponse({ detail: 'Authentication required' }, 401)
        }
        return null
      }),
    )

    renderLive()

    expect(await screen.findByText('Sign in to open this interview.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login?next=/interview/7',
    )
    expect(screen.queryByText('Could not load the interview.')).not.toBeInTheDocument()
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
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    expect(
      screen.getByText('That question was already answered — here is the current question.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/Or type your answer/)).toHaveValue(
      'A list is mutable; a tuple is immutable.',
    )
    const questionFetches = fetchMock.mock.calls.filter(
      ([input]) => input === `${API}/api/interviews/7/current-question`,
    )
    expect(questionFetches).toHaveLength(2)
  })

  it('puts spoken text in the textarea, stops on request, and submits the edit', async () => {
    const recognitions = stubRecognition()
    let questionCalls = 0
    const fetchMock = liveFetch((url, method) => {
      if (url === `${API}/api/interviews/7` && method === 'GET') {
        return jsonResponse(VOICE_SESSION)
      }
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))

    const recognition = recognitions[0]
    expect(recognition.start).toHaveBeenCalledTimes(1)
    expect(recognition.continuous).toBe(true)
    expect(recognition.interimResults).toBe(true)
    expect(recognition.maxAlternatives).toBe(1)

    act(() => {
      recognition.onresult?.(speechResults(null, 'A list is'))
    })
    expect(screen.getByText('A list is')).toBeInTheDocument()

    act(() => {
      recognition.onresult?.(speechResults('A list is mutable.', null))
    })
    const textarea = screen.getByLabelText(/Or type your answer/)
    expect(textarea).toHaveValue('A list is mutable.')

    fireEvent.change(textarea, {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Stop Recording' }))

    expect(recognition.stop).toHaveBeenCalledTimes(1)
    expect(textarea).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()

    const submitCall = fetchMock.mock.calls.find(
      ([input]) => input === `${API}/api/interviews/7/responses`,
    )
    expect(JSON.parse(String(submitCall?.[1]?.body))).toMatchObject({
      response_text: 'A list is mutable; a tuple is immutable.',
    })
  })

  it('stops listening after three seconds without a result', async () => {
    const recognitions = stubRecognition()
    vi.stubGlobal('fetch', voiceFetch())

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))

    act(() => {
      vi.advanceTimersByTime(3001)
    })

    expect(recognitions[0].stop).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Record Answer' })).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('shows the mapped message when the microphone is blocked', async () => {
    const recognitions = stubRecognition()
    vi.stubGlobal('fetch', voiceFetch())

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))
    act(() => {
      recognitions[0].onerror?.({ error: 'not-allowed' })
    })

    expect(
      await screen.findByText(
        'Microphone access was blocked. Allow it in your browser, or type your answer.',
      ),
    ).toBeInTheDocument()

    const textarea = screen.getByLabelText(/Or type your answer/)
    fireEvent.change(textarea, { target: { value: 'Typed after denial.' } })
    expect(textarea).toHaveValue('Typed after denial.')
  })

  it('falls back to typing when speech input is unsupported', async () => {
    vi.stubGlobal('fetch', voiceFetch())

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    expect(
      screen.getByText("Voice input isn't supported in this browser. Type your answer."),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Record Answer' }),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Or type your answer/)).toBeInTheDocument()
  })

  it('aborts recognition when the screen unmounts while listening', async () => {
    const recognitions = stubRecognition()
    vi.stubGlobal('fetch', voiceFetch())

    const view = renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))
    view.unmount()

    expect(recognitions[0].abort).toHaveBeenCalledTimes(1)
  })

  it('cancels interviewer speech before opening the microphone', async () => {
    const speech = stubSpeech()
    stubRecognition()
    vi.stubGlobal('fetch', voiceFetch())

    renderLive()

    await waitFor(() => expect(speech.spoken).toHaveLength(1))
    const before = speech.cancel.mock.calls.length
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))

    expect(speech.cancel.mock.calls.length).toBeGreaterThan(before)
    expect(screen.getByText('Speech is processed by your browser\'s speech service. Audio is not stored by this app.')).toBeInTheDocument()
  })

  it('shows no microphone control in text mode', async () => {
    vi.stubGlobal(
      'fetch',
      liveFetch((url, method) => {
        if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(SESSION)
        if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
        if (url === `${API}/api/interviews/7/current-question`) return jsonResponse(QUESTION_1)
        return null
      }),
    )

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Record Answer' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Speech is processed by your browser/)).not.toBeInTheDocument()
  })

  it('shows the reply above the next question and speaks them as one turn', async () => {
    const speech = stubSpeech()
    let questionCalls = 0
    vi.stubGlobal(
      'fetch',
      liveFetch((url, method) => {
        if (url === `${API}/api/interviews/7` && method === 'GET') {
          return jsonResponse(SESSION)
        }
        if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
        if (url === `${API}/api/interviews/7/current-question`) {
          questionCalls += 1
          return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
        }
        if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
        if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
        return null
      }),
    )

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'A list is mutable; a tuple is immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    const reply = await screen.findByText(EVALUATION.interviewer_reply as string)
    const question = await screen.findByText(QUESTION_2.question_text)
    // The reply sits above the question in the caption bubble.
    expect(
      reply.compareDocumentPosition(question) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    await waitFor(() =>
      expect(speech.spoken).toEqual([
        QUESTION_1.question_text,
        `${EVALUATION.interviewer_reply} ${QUESTION_2.question_text}`,
      ]),
    )
  })

  it('does not re-speak the answered question while the next turn is being evaluated', async () => {
    const speech = stubSpeech()
    const QUESTION_3: QuestionPublic = {
      ...QUESTION_2,
      question_id: 3,
      question_text: 'How do Python generators differ from lists?',
    }
    let responseCalls = 0
    let questionCalls = 0
    let releaseSecondEvaluation: (() => void) | null = null
    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      const url = input
      const method = init?.method ?? 'GET'
      if (url === `${API}/api/interviews/7` && method === 'GET') return jsonResponse(SESSION)
      if (url === `${API}/api/interviews/7/report`) return jsonResponse(REPORT)
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(
          questionCalls === 1 ? QUESTION_1 : questionCalls === 2 ? QUESTION_2 : QUESTION_3,
        )
      }
      if (url === `${API}/api/interviews/7/responses`) {
        responseCalls += 1
        return jsonResponse({ response_id: responseCalls === 1 ? 11 : 12 })
      }
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      if (url === `${API}/api/responses/12/evaluate`) {
        // Hold the second evaluation open so any stray re-speak is visible.
        return new Promise<Response>((resolve) => {
          releaseSecondEvaluation = () => resolve(jsonResponse(EVALUATION))
        })
      }
      if (url === `${API}/health`) return jsonResponse({ status: 'ok', llm_configured: true })
      throw new Error(`unexpected request ${method} ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'Lists are mutable, tuples are immutable.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
    await screen.findByText(QUESTION_2.question_text)
    await waitFor(() =>
      expect(speech.spoken).toEqual([
        QUESTION_1.question_text,
        `${EVALUATION.interviewer_reply} ${QUESTION_2.question_text}`,
      ]),
    )

    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'Decorators wrap a function.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    await waitFor(() => expect(releaseSecondEvaluation).not.toBeNull())
    // While the evaluation is pending the finished turn must stay silent.
    expect(speech.spoken).toEqual([
      QUESTION_1.question_text,
      `${EVALUATION.interviewer_reply} ${QUESTION_2.question_text}`,
    ])

    act(() => releaseSecondEvaluation?.())
    expect(await screen.findByText(QUESTION_3.question_text)).toBeInTheDocument()
    await waitFor(() =>
      expect(speech.spoken).toEqual([
        QUESTION_1.question_text,
        `${EVALUATION.interviewer_reply} ${QUESTION_2.question_text}`,
        `${EVALUATION.interviewer_reply} ${QUESTION_3.question_text}`,
      ]),
    )
  })

  it('auto-listens after the reply when the answer came from the mic', async () => {
    const speech = stubSpeech()
    const recognitions = stubRecognition()
    let questionCalls = 0
    vi.stubGlobal('fetch', voiceFetch((url) => {
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    }))

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))
    act(() => {
      recognitions[0].onresult?.(speechResults('A list is mutable.', null))
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    await waitFor(() =>
      expect(speech.spoken).toContain(
        `${EVALUATION.interviewer_reply} ${QUESTION_2.question_text}`,
      ),
    )
    // The mic stays closed until the interviewer turn finishes.
    expect(recognitions).toHaveLength(1)

    act(() => speech.finish())

    await waitFor(() => expect(recognitions).toHaveLength(2))
    expect(recognitions[1].start).toHaveBeenCalledTimes(1)
  })

  it('does not auto-listen when the answer was typed', async () => {
    const speech = stubSpeech()
    const recognitions = stubRecognition()
    let questionCalls = 0
    vi.stubGlobal('fetch', voiceFetch((url) => {
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    }))

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Or type your answer/), {
      target: { value: 'Typed answer.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    await waitFor(() =>
      expect(speech.spoken).toContain(
        `${EVALUATION.interviewer_reply} ${QUESTION_2.question_text}`,
      ),
    )
    act(() => speech.finish())

    expect(recognitions).toHaveLength(0)
  })

  it('does not auto-listen when the candidate muted the interviewer', async () => {
    localStorage.setItem('interviewsim.muted', 'true')
    const speech = stubSpeech()
    const recognitions = stubRecognition()
    let questionCalls = 0
    vi.stubGlobal('fetch', voiceFetch((url) => {
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    }))

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))
    act(() => {
      recognitions[0].onresult?.(speechResults('A list is mutable.', null))
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    expect(speech.spoken).toHaveLength(0)
    expect(recognitions).toHaveLength(1)
  })

  it('does not auto-listen after a cancelled interviewer turn', async () => {
    const speech = stubSpeech()
    const recognitions = stubRecognition()
    let questionCalls = 0
    vi.stubGlobal('fetch', voiceFetch((url) => {
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return jsonResponse(questionCalls === 1 ? QUESTION_1 : QUESTION_2)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    }))

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))
    act(() => {
      recognitions[0].onresult?.(speechResults('A list is mutable.', null))
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText(QUESTION_2.question_text)).toBeInTheDocument()
    await waitFor(() =>
      expect(speech.spoken).toContain(
        `${EVALUATION.interviewer_reply} ${QUESTION_2.question_text}`,
      ),
    )
    act(() => speech.fail('canceled'))

    expect(recognitions).toHaveLength(1)
  })

  it('does not auto-listen when the answer completed the session', async () => {
    const speech = stubSpeech()
    const recognitions = stubRecognition()
    let questionCalls = 0
    let sessionCalls = 0
    vi.stubGlobal('fetch', voiceFetch((url, method) => {
      if (url === `${API}/api/interviews/7` && method === 'GET') {
        sessionCalls += 1
        return jsonResponse(
          sessionCalls === 1
            ? VOICE_SESSION
            : { ...VOICE_SESSION, status: 'completed', completed_at: '2026-01-01T10:05:00' },
        )
      }
      if (url === `${API}/api/interviews/7/current-question`) {
        questionCalls += 1
        return questionCalls === 1
          ? jsonResponse(QUESTION_1)
          : jsonResponse({ detail: 'Session completed' }, 409)
      }
      if (url === `${API}/api/interviews/7/responses`) return jsonResponse({ response_id: 11 })
      if (url === `${API}/api/responses/11/evaluate`) return jsonResponse(EVALUATION)
      return null
    }))

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))
    act(() => {
      recognitions[0].onresult?.(speechResults('A list is mutable.', null))
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))

    expect(await screen.findByText('Interview complete')).toBeInTheDocument()
    act(() => speech.finish())

    expect(recognitions).toHaveLength(1)
  })

  it('stays idle and shows a message when recognition cannot start', async () => {
    class BrokenRecognition {
      continuous = false
      interimResults = false
      lang = ''
      maxAlternatives = 0
      onresult = null
      onerror = null
      onend = null
      start = vi.fn(() => {
        throw new Error('boom')
      })
      stop = vi.fn()
      abort = vi.fn()
    }

    vi.stubGlobal('SpeechRecognition', BrokenRecognition)
    vi.stubGlobal('fetch', voiceFetch())

    renderLive()

    expect(await screen.findByText(QUESTION_1.question_text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Record Answer' }))

    expect(
      await screen.findByText('Speech recognition could not start. Type your answer.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Stop Recording' }),
    ).not.toBeInTheDocument()

    const textarea = screen.getByLabelText(/Or type your answer/)
    fireEvent.change(textarea, { target: { value: 'Typed instead.' } })
    expect(textarea).toHaveValue('Typed instead.')
    expect(screen.getByRole('button', { name: 'Submit answer' })).toBeEnabled()
  })
})

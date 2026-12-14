import type {
  Evaluation,
  Health,
  InterviewSession,
  InterviewSessionCreate,
  Performance,
  QuestionPublic,
  Report,
  ResponseSubmitResult,
} from '../types/api'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

interface ValidationIssue {
  loc?: (string | number)[]
  msg?: unknown
}

function flattenDetail(detail: unknown): string {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const messages = detail.map((issue: ValidationIssue | unknown) => {
      if (issue && typeof issue === 'object' && 'msg' in issue) {
        const item = issue as ValidationIssue
        const location = Array.isArray(item.loc) ? item.loc.join('.') : ''
        const message = String(item.msg)
        return location ? `${location}: ${message}` : message
      }
      return String(issue)
    })
    if (messages.length > 0) return messages.join('; ')
  }
  return 'The request failed.'
}

export class ApiError extends Error {
  readonly status: number
  readonly detail: string

  constructor(status: number, detail: string) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!response.ok) {
    let detail: unknown = response.statusText
    try {
      const body: unknown = await response.json()
      if (body && typeof body === 'object' && 'detail' in body) {
        detail = (body as { detail: unknown }).detail
      }
    } catch {
      // Keep the status text when the body is not JSON.
    }
    throw new ApiError(response.status, flattenDetail(detail))
  }
  return (await response.json()) as T
}

export function createSession(config: InterviewSessionCreate): Promise<InterviewSession> {
  return request('/api/interviews', {
    method: 'POST',
    body: JSON.stringify(config),
  })
}

export function listSessions(): Promise<InterviewSession[]> {
  return request('/api/interviews')
}

export function getHealth(): Promise<Health> {
  return request('/health')
}

export function startSession(sessionId: number): Promise<InterviewSession> {
  return request(`/api/interviews/${sessionId}/start`, { method: 'POST' })
}

export function getSession(sessionId: number): Promise<InterviewSession> {
  return request(`/api/interviews/${sessionId}`)
}

export function getCurrentQuestion(sessionId: number): Promise<QuestionPublic> {
  return request(`/api/interviews/${sessionId}/current-question`)
}

export function submitResponse(
  sessionId: number,
  questionId: number,
  responseText: string,
): Promise<ResponseSubmitResult> {
  return request(`/api/interviews/${sessionId}/responses`, {
    method: 'POST',
    body: JSON.stringify({ question_id: questionId, response_text: responseText }),
  })
}

export function evaluateResponse(responseId: number): Promise<Evaluation> {
  return request(`/api/responses/${responseId}/evaluate`, { method: 'POST' })
}

export function getReport(sessionId: number): Promise<Report> {
  return request(`/api/interviews/${sessionId}/report`)
}

export function getPerformance(): Promise<Performance> {
  return request('/api/performance')
}

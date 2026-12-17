import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { InterviewSetup } from '../pages/InterviewSetup'
import { jsonResponse } from '../test/http'

const API = 'http://localhost:8000'

const SESSION = {
  session_id: 7,
  user_id: null,
  job_role: 'python',
  experience_level: 'beginner',
  interview_type: 'technical',
  difficulty: 'easy',
  duration: 10,
  mode: 'text',
  status: 'created',
  started_at: null,
  completed_at: null,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('InterviewSetup', () => {
  it('creates the session, starts it, then navigates', async () => {
    const fetchMock = vi.fn(async (input: string, _init?: RequestInit) => {
      if (input === `${API}/health`) {
        return jsonResponse({ status: 'ok', llm_configured: true })
      }
      if (input === `${API}/api/interviews`) return jsonResponse(SESSION)
      if (input === `${API}/api/interviews/7/start`) {
        return jsonResponse({ ...SESSION, status: 'in_progress' })
      }
      throw new Error(`unexpected request ${input}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/setup']}>
        <Routes>
          <Route path="/setup" element={<InterviewSetup />} />
          <Route path="/interview/:sessionId" element={<div>live interview route</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Job role'), { target: { value: 'python' } })
    expect(
      screen.getByText('Python Developer · Beginner (L3) · Technical interview · Easy · 10 min'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start interview' }))

    expect(await screen.findByText('live interview route')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      `${API}/api/interviews`,
      expect.objectContaining({ method: 'POST' }),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      `${API}/api/interviews/7/start`,
      expect.objectContaining({ method: 'POST' }),
    )
    const createCall = fetchMock.mock.calls.find(
      ([input]) => input === `${API}/api/interviews`,
    )?.[1] as RequestInit
    expect(JSON.parse(String(createCall.body))).toMatchObject({
      job_role: 'python',
      experience_level: 'beginner',
      interview_type: 'technical',
      difficulty: 'easy',
      duration: 10,
      mode: 'text',
    })
  })

  it('shows the start error and keeps the form when creating the session fails', async () => {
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

    render(
      <MemoryRouter initialEntries={['/setup']}>
        <Routes>
          <Route path="/setup" element={<InterviewSetup />} />
          <Route path="/interview/:sessionId" element={<div>live interview route</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Job role'), { target: { value: 'python' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start interview' }))

    expect(
      await screen.findByText('Could not start the interview. Is the backend running?'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Job role')).toHaveValue('python')
    expect(screen.getByRole('button', { name: 'Start interview' })).toBeEnabled()
  })

  it('asks signed-out visitors to sign in and keeps the form values', async () => {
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

    render(
      <MemoryRouter initialEntries={['/setup']}>
        <Routes>
          <Route path="/setup" element={<InterviewSetup />} />
          <Route path="/interview/:sessionId" element={<div>live interview route</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Job role'), { target: { value: 'python' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start interview' }))

    expect(await screen.findByText('Sign in to start an interview.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login?next=/setup',
    )
    expect(screen.getByLabelText('Job role')).toHaveValue('python')
    expect(
      screen.queryByText('Could not start the interview. Is the backend running?'),
    ).not.toBeInTheDocument()
  })
})

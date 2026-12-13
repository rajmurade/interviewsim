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
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(SESSION))
      .mockResolvedValueOnce(jsonResponse({ ...SESSION, status: 'in_progress' }))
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
    fireEvent.click(screen.getByRole('button', { name: 'Start interview' }))

    expect(await screen.findByText('live interview route')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `${API}/api/interviews`,
      expect.objectContaining({ method: 'POST' }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${API}/api/interviews/7/start`,
      expect.objectContaining({ method: 'POST' }),
    )
    const createCall = fetchMock.mock.calls[0][1] as RequestInit
    expect(JSON.parse(String(createCall.body))).toMatchObject({
      job_role: 'python',
      experience_level: 'beginner',
      interview_type: 'technical',
      difficulty: 'easy',
      duration: 10,
      mode: 'text',
    })
  })
})

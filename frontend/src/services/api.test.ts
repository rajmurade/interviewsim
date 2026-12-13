import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, createSession } from '../services/api'
import { jsonResponse } from '../test/http'
import type { InterviewSessionCreate } from '../types/api'

const CONFIG: InterviewSessionCreate = {
  job_role: 'python',
  experience_level: 'beginner',
  interview_type: 'technical',
  difficulty: 'easy',
  duration: 10,
  mode: 'text',
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('api client', () => {
  it('flattens a 422 detail array into one readable sentence', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            detail: [
              {
                loc: ['body', 'duration'],
                msg: 'Input should be 10, 20, 30 or 45',
                type: 'literal_error',
              },
            ],
          },
          422,
        ),
      ),
    )

    const error = await createSession(CONFIG).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 422 })
    expect((error as ApiError).detail).toBe(
      'body.duration: Input should be 10, 20, 30 or 45',
    )
  })
})

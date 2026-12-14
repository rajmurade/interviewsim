import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Avatar } from './Avatar'
import { jsonResponse } from '../../test/http'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Avatar', () => {
  it('shows the placeholder when no model file is configured', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ detail: 'Not Found' }, 404)),
    )

    render(<Avatar state="idle" />)

    expect(
      await screen.findByText(
        'Add a licensed .vrm avatar to public/avatars/interviewer.vrm',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('A')).toBeInTheDocument()
  })
})

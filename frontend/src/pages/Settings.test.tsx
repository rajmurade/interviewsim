import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Settings } from '../pages/Settings'
import { useAuthStore } from '../stores/authStore'
import type { User } from '../types/api'

const USER: User = {
  user_id: 7,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  created_at: '2026-12-14T10:00:00Z',
}

function renderSettings() {
  return render(
    <MemoryRouter>
      <Settings />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  useAuthStore.setState({ token: null, user: null })
})

afterEach(() => {
  useAuthStore.setState({ token: null, user: null })
  window.localStorage.clear()
})

describe('Settings', () => {
  it('stores the interviewer voice preference from the toggle', () => {
    useAuthStore.setState({ token: 'token-123', user: USER })
    renderSettings()

    const toggle = screen.getByRole('switch', {
      name: 'The interviewer speaks questions',
    })
    expect(toggle).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(toggle)
    expect(window.localStorage.getItem('interviewsim.muted')).toBe('true')
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(toggle)
    expect(window.localStorage.getItem('interviewsim.muted')).toBe('false')
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })

  it('explains anonymous mode and offers Sign In when signed out', () => {
    renderSettings()

    expect(screen.getByText('Anonymous mode')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })
})

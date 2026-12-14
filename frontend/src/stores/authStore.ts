import { create } from 'zustand'
import { getMe } from '../services/api'
import type { User } from '../types/api'

const TOKEN_KEY = 'interviewsim.token'
const USER_KEY = 'interviewsim.user'

function readStored(): { token: string | null; user: User | null } {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const rawUser = localStorage.getItem(USER_KEY)
    if (!token || !rawUser) return { token: null, user: null }
    const user = JSON.parse(rawUser) as User
    if (typeof user.user_id !== 'number' || typeof user.email !== 'string') {
      return { token: null, user: null }
    }
    return { token, user }
  } catch {
    return { token: null, user: null }
  }
}

function isUnauthorized(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error as { status: unknown }).status === 401
  )
}

interface AuthState {
  token: string | null
  user: User | null
  signIn: (token: string, user: User) => void
  signOut: () => void
  hydrate: () => void
}

const stored = readStored()

export const useAuthStore = create<AuthState>((set) => ({
  ...stored,
  signIn: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    set({ token, user })
  },
  signOut: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    set({ token: null, user: null })
  },
  hydrate: () => {
    const current = readStored()
    set(current)
    if (!current.token) return
    // Deferred so api.ts finishes initialising when this module is imported first.
    queueMicrotask(() => {
      getMe()
        .then((user) => {
          localStorage.setItem(USER_KEY, JSON.stringify(user))
          set({ user })
        })
        .catch((error: unknown) => {
          // request() already signs out on the 401; only act if it did not.
          if (isUnauthorized(error) && useAuthStore.getState().token) {
            useAuthStore.getState().signOut()
          }
        })
    })
  },
}))

useAuthStore.getState().hydrate()

import { useEffect, useState } from 'react'
import { getHealth } from '../services/api'

// One health check per page load; navigation reuses the answer.
let cached: boolean | null | undefined
let inFlight: Promise<boolean | null> | null = null

function load(): Promise<boolean | null> {
  if (cached !== undefined) return Promise.resolve(cached)
  inFlight ??= getHealth()
    .then((health) => health.llm_configured)
    .catch(() => null)
    .then((value) => {
      // A failed check is not cached, so the next screen can retry quietly.
      if (value !== null) cached = value
      inFlight = null
      return value
    })
  return inFlight
}

export function useLlmConfigured(): boolean | null {
  const [llmConfigured, setLlmConfigured] = useState<boolean | null>(cached ?? null)

  useEffect(() => {
    let active = true
    void load().then((value) => {
      if (active) setLlmConfigured(value)
    })
    return () => {
      active = false
    }
  }, [])

  return llmConfigured
}

// Test seam: production loads the app once, so the cache never needs clearing.
export function resetHealthCache(): void {
  cached = undefined
  inFlight = null
}

import { useLlmConfigured } from '../hooks/useLlmConfigured'

export const OFFLINE_EXPLANATION =
  'AI evaluation is offline. Answers are saved, but scores and topic analysis stay empty until LLM_API_KEY and LLM_MODEL are set in .env and the backend is restarted.'

export function OfflineBanner() {
  const llmConfigured = useLlmConfigured()
  if (llmConfigured !== false) return null

  return (
    <div
      role="note"
      className="mb-8 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm leading-relaxed text-body"
    >
      {OFFLINE_EXPLANATION}
    </div>
  )
}

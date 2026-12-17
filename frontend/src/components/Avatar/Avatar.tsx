import { Component, lazy, Suspense, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { AvatarState } from '../../avatar/state'

const MODEL_URL = import.meta.env.VITE_AVATAR_URL ?? '/avatars/interviewer.vrm'

const AvatarScene = lazy(() => import('./AvatarScene'))

let loggedFailure = false

function logAvatarFailure() {
  if (loggedFailure) return
  loggedFailure = true
  console.warn(
    `[avatar] 3D interviewer unavailable (${MODEL_URL}); showing the placeholder card.`,
  )
}

function Placeholder({ note }: { note: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full border border-line bg-subtle text-3xl font-semibold text-paper">
        A
      </div>
      <p className="max-w-[17rem] text-xs leading-relaxed text-muted">{note}</p>
    </div>
  )
}

interface BoundaryProps {
  onFail: () => void
  children: ReactNode
}

class SceneBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFail()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function Avatar({ state }: { state: AvatarState }) {
  const [status, setStatus] = useState<'checking' | 'ready' | 'missing' | 'failed'>('checking')

  useEffect(() => {
    let active = true
    fetch(MODEL_URL, { method: 'HEAD' })
      .then((response) => {
        // A dev server's SPA fallback answers missing files with index.html, so
        // an HTML body means "no model" even when the status is 200.
        const html = response.headers.get('content-type')?.includes('text/html') ?? false
        if (active) setStatus(response.ok && !html ? 'ready' : 'missing')
      })
      .catch(() => {
        if (active) setStatus('missing')
      })
    return () => {
      active = false
    }
  }, [])

  if (status === 'checking') return null

  if (status === 'ready') {
    return (
      <div aria-hidden="true" className="h-full w-full">
        <SceneBoundary
          onFail={() => {
            logAvatarFailure()
            setStatus('failed')
          }}
        >
          <Suspense fallback={null}>
            <AvatarScene
              url={MODEL_URL}
              state={state}
              onFail={() => {
                logAvatarFailure()
                setStatus('failed')
              }}
            />
          </Suspense>
        </SceneBoundary>
      </div>
    )
  }

  return (
    <Placeholder
      note={
        status === 'failed'
          ? 'The 3D interviewer could not start on this device. The interview works the same without it.'
          : 'Add a licensed .vrm avatar to public/avatars/interviewer.vrm'
      }
    />
  )
}

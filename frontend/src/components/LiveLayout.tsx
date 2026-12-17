import type { ReactNode } from 'react'

export function LiveLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-paper">
      {children}
      <footer className="mx-auto mt-16 w-full max-w-6xl border-t border-line px-4 py-6 text-center text-xs text-muted sm:px-6 lg:px-8">
        Text-mode practice interviews. Practice feedback, not a hiring decision.
      </footer>
    </div>
  )
}

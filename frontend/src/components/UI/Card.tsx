import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds a soft blue glow across the top edge. */
  glow?: boolean
  children: ReactNode
}

export function Card({ glow = false, className = '', children, ...props }: CardProps) {
  return (
    <div
      {...props}
      className={`relative overflow-hidden rounded-2xl border border-line bg-panel shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_18px_50px_-28px_rgba(0,0,0,0.7)] ${className}`}
    >
      {glow ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(59,130,246,0.28),transparent_72%)]"
        />
      ) : null}
      <div className="relative">{children}</div>
    </div>
  )
}

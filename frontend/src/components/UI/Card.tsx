import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export function Card({ className = '', children, ...props }: CardProps) {
  return (
    <div
      {...props}
      className={`relative overflow-hidden rounded-xl border border-line bg-surface ${className}`}
    >
      <div className="relative">{children}</div>
    </div>
  )
}

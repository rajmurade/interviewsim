import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  'aria-label': string
  children: ReactNode
}

export function IconButton({
  'aria-label': label,
  children,
  className = '',
  type,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      aria-label={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-panel-strong/60 text-muted transition-colors duration-150 hover:border-amber/50 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

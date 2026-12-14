import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'quiet'

const variants: Record<Variant, string> = {
  primary:
    'bg-amber text-ink enabled:hover:bg-amber-hover enabled:active:bg-amber-hover border border-transparent',
  secondary:
    'bg-transparent text-paper border border-line enabled:hover:border-muted enabled:hover:bg-panel',
  quiet: 'bg-transparent text-muted border border-transparent enabled:hover:text-paper',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'primary', className = '', type, ...props }: ButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold tracking-tight transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-panel disabled:text-muted disabled:opacity-100 ${variants[variant]} ${className}`}
      {...props}
    />
  )
}

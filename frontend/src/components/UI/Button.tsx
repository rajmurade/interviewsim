import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'quiet'

const variants: Record<Variant, string> = {
  primary:
    'border border-transparent bg-paper text-white enabled:hover:bg-[#27272A] enabled:active:bg-[#27272A]',
  secondary:
    'border border-line bg-surface text-paper enabled:hover:border-line enabled:hover:bg-subtle',
  quiet: 'border border-transparent bg-transparent text-muted enabled:hover:text-paper',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'primary', className = '', type, ...props }: ButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold tracking-tight transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:border-line disabled:bg-subtle disabled:text-muted disabled:opacity-100 ${variants[variant]} ${className}`}
      {...props}
    />
  )
}

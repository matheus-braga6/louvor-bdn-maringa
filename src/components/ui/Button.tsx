import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { Spinner } from './Spinner'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'active'
type Size = 'sm' | 'md'

const variants: Record<Variant, string> = {
  primary:
    'bg-linear-to-b from-brand-500 to-brand-600 text-white ring-1 ring-inset ring-white/10 hover:from-brand-400 hover:to-brand-500',
  secondary:
    'bg-surface text-fg-soft ring-1 ring-inset ring-line-strong hover:bg-muted hover:text-fg',
  ghost: 'text-fg-muted hover:bg-muted hover:text-fg',
  danger:
    'bg-red-50 text-red-700 ring-1 ring-inset ring-red-300 hover:bg-red-100 dark:bg-red-950/70 dark:text-red-300 dark:ring-red-800 dark:hover:bg-red-900/70',
  /** algo ligado/tocando (ex.: "Parar click") */
  active: 'bg-success/15 text-success ring-1 ring-inset ring-success/40 hover:bg-success/20',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium whitespace-nowrap transition-all',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400',
        'disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  )
}

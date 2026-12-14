import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** Superfície padrão: no escuro, vidro levemente translúcido com brilho no topo. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-surface shadow-sm shadow-black/5',
        'dark:bg-surface/80 dark:bg-linear-to-b dark:from-white/[0.035] dark:to-transparent dark:shadow-black/30 dark:backdrop-blur',
        className,
      )}
      {...props}
    />
  )
}

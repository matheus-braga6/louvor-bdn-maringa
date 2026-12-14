import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle aria-hidden className={cn('size-5 animate-spin', className)} />
}

/** `spinnerOnly`: só o ícone girando (o texto fica apenas para leitores de tela). */
export function PageLoader({
  label = 'Carregando…',
  spinnerOnly = false,
}: {
  label?: string
  spinnerOnly?: boolean
}) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-fg-muted">
      <Spinner />
      <span className={spinnerOnly ? 'sr-only' : 'text-sm'}>{label}</span>
    </div>
  )
}

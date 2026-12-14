import { ChevronLeft, ChevronRight } from 'lucide-react'
import { currentMonth, formatMonth, shiftMonth, type MonthRef } from '@/lib/dates'

type MonthNavigatorProps = {
  value: MonthRef
  onChange: (value: MonthRef) => void
}

/**
 * Ocupa a largura que o elemento pai der: quem usa decide se fica largo (empilhado)
 * ou no tamanho do conteúdo. No celular não mostra o botão "Hoje".
 */
export function MonthNavigator({ value, onChange }: MonthNavigatorProps) {
  const today = currentMonth()
  const isCurrent = value.year === today.year && value.month === today.month

  return (
    <div className="flex w-full items-center gap-2">
      <div className="flex flex-1 items-center rounded-xl border border-line bg-surface/80 p-1">
        <button
          type="button"
          onClick={() => onChange(shiftMonth(value, -1))}
          className="rounded-lg p-1.5 text-fg-muted hover:bg-muted hover:text-fg"
          aria-label="Mês anterior"
        >
          <ChevronLeft className="size-5" />
        </button>
        <span className="min-w-40 flex-1 text-center text-sm font-semibold text-fg first-letter:uppercase">
          {formatMonth(value)}
        </span>
        <button
          type="button"
          onClick={() => onChange(shiftMonth(value, 1))}
          className="rounded-lg p-1.5 text-fg-muted hover:bg-muted hover:text-fg"
          aria-label="Próximo mês"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      {!isCurrent && (
        <button
          type="button"
          onClick={() => onChange(today)}
          className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-accent hover:bg-accent-soft sm:block"
        >
          Hoje
        </button>
      )}
    </div>
  )
}

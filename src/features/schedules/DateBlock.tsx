import { cn } from '@/lib/cn'
import { formatWeekdayShort, parseISODate } from '@/lib/dates'

/** Bloquinho de data estilo calendário: "DOM / 14". */
export function DateBlock({ date, highlight = false }: { date: string; highlight?: boolean }) {
  return (
    <div
      className={cn(
        'flex w-14 shrink-0 flex-col items-center rounded-xl py-1.5 ring-1 ring-inset',
        highlight
          ? 'bg-linear-to-b from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-900/30 ring-white/15'
          : 'bg-muted text-fg-soft ring-line',
      )}
    >
      <span className="text-[11px] font-semibold tracking-wide uppercase opacity-80">
        {formatWeekdayShort(date)}
      </span>
      <span className="text-xl leading-tight font-bold">{parseISODate(date).getDate()}</span>
    </div>
  )
}

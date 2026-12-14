import { Check, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

type FrontOption = { id: string; name: string; color: string }

type FrontFilterProps = {
  fronts: FrontOption[]
  /** ids marcados; vazio = todas as equipes */
  selected: string[]
  onChange: (selected: string[]) => void
}

/** Botão "Equipes" com lista em dropdown para filtrar por banda/frente (várias de uma vez). */
export function FrontFilter({ fronts, selected, onChange }: FrontFilterProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Fecha ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id])
  }

  const active = selected.length > 0

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          'flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium ring-1 transition-colors ring-inset',
          active
            ? 'bg-accent-soft text-accent ring-accent/30'
            : 'bg-surface text-fg-soft ring-line-strong hover:bg-muted hover:text-fg dark:bg-white/[0.03]',
        )}
      >
        <SlidersHorizontal className="size-4" />
        Equipes
        {active && (
          <span className="flex size-5 items-center justify-center rounded-full bg-accent text-xs font-semibold text-canvas">
            {selected.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-line bg-surface p-2 shadow-2xl shadow-black/40">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
              Filtrar por equipe
            </p>
            {active && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs font-medium text-accent hover:underline"
              >
                Limpar
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {fronts.map((front) => {
              const checked = selected.includes(front.id)
              return (
                <button
                  key={front.id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={checked}
                  onClick={() => toggle(front.id)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-fg-soft transition-colors hover:bg-muted hover:text-fg"
                >
                  <span
                    className={cn(
                      'flex size-4 shrink-0 items-center justify-center rounded border transition-colors',
                      checked ? 'border-brand-500 bg-brand-500 text-white' : 'border-line-strong',
                    )}
                  >
                    {checked && <Check className="size-3" />}
                  </span>
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: front.color }}
                  />
                  <span className="truncate">{front.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

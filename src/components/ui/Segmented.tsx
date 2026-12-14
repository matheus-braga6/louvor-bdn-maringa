import { cn } from '@/lib/cn'

type SegmentedOption<T> = { value: T; label: string }

/** Grupo de botões em que só uma opção fica ativa (ex.: "Normal ×1 | Dobrado ×2"). */
export function Segmented<T extends string | boolean>({
  options,
  value,
  onChange,
  label,
  fullWidth = false,
}: {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  /** ocupa a largura toda, com as opções divididas por igual */
  fullWidth?: boolean
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'gap-1 rounded-xl bg-muted/70 p-1 ring-1 ring-line ring-inset',
        fullWidth ? 'flex w-full' : 'inline-flex',
      )}
    >
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-9 flex-1 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors',
            option.value === value
              ? 'bg-surface text-fg ring-1 ring-line'
              : 'text-fg-muted hover:text-fg',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

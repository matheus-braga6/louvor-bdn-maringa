import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useTheme, type Theme } from '@/lib/theme'

const options: { value: Theme; label: string; icon: typeof Moon }[] = [
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'light', label: 'Claro', icon: Sun },
]

/** Seletor Escuro/Claro. `compact` mostra só um botão com ícone (barra do celular). */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme, toggleTheme } = useTheme()

  if (compact) {
    const Icon = theme === 'dark' ? Sun : Moon
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className="rounded-lg p-2 text-fg-muted hover:bg-muted hover:text-fg"
        aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
      >
        <Icon className="size-5" />
      </button>
    )
  }

  return (
    <div className="flex rounded-xl bg-muted p-1 ring-1 ring-line ring-inset" role="group">
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          aria-pressed={theme === value}
          className={cn(
            'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors',
            theme === value ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-muted hover:text-fg',
          )}
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  )
}

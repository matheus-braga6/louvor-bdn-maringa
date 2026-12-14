import { Menu, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/cn'
import { Logo } from './Logo'

export type ShellNavItem = { to: string; label: string; icon: LucideIcon; end?: boolean }
export type ShellNavSection = { title?: string; items: ShellNavItem[] }

type AppShellProps = {
  homeTo: string
  sections: ShellNavSection[]
  /** Conteúdo fixo no rodapé do painel lateral (login, usuário, tema...). */
  footer: ReactNode
}

/** Estrutura com painel lateral, usada pela área pública e pela área admin. */
export function AppShell({ homeTo, sections, footer }: AppShellProps) {
  const location = useLocation()
  // O menu do celular fica aberto só na página em que foi aberto:
  // ao navegar, o pathname muda e ele fecha sozinho (com animação).
  const [openOnPath, setOpenOnPath] = useState<string | null>(null)
  const mobileOpen = openOnPath === location.pathname
  const closeMenu = () => setOpenOnPath(null)

  // Com o menu aberto, a página de fundo não rola.
  useEffect(() => {
    if (!mobileOpen) return
    const html = document.documentElement
    const previous = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = previous
    }
  }, [mobileOpen])

  const renderSidebar = (onClose?: () => void) => (
    <div className="flex h-full flex-col gap-8 border-r border-line bg-sidebar/85 px-4 py-6 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2">
        <Link to={homeTo} className="px-2" onClick={onClose}>
          <Logo />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-fg-muted hover:bg-muted hover:text-fg"
            aria-label="Fechar menu"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* -mr-3/pr-3: a área de rolagem avança sobre a margem do menu, então a barra fica
          afastada dos itens (sem mudar nada quando não há rolagem) */}
      <nav className="-mr-3 flex-1 space-y-6 overflow-y-auto pr-3">
        {sections.map((section, index) => (
          <div key={section.title ?? index}>
            {section.title && (
              <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
                {section.title}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                      isActive
                        ? 'bg-linear-to-r from-brand-500 to-brand-700 text-white ring-1 ring-white/10 ring-inset'
                        : 'text-fg-muted hover:bg-muted hover:text-fg',
                    )
                  }
                >
                  <Icon className="size-4" />
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-3">{footer}</div>
    </div>
  )

  return (
    <div className="min-h-svh lg:pl-68">
      {/* Painel lateral (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 lg:block">{renderSidebar()}</aside>

      {/* Painel lateral (celular): sempre montado, para animar a entrada e a saída */}
      <div
        className={cn('fixed inset-0 z-40 lg:hidden', !mobileOpen && 'pointer-events-none')}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <div
          className={cn(
            'absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={closeMenu}
        />
        <aside
          className={cn(
            'relative h-full w-68 max-w-[85vw] shadow-2xl shadow-black/40 transition-transform duration-300 ease-out motion-reduce:transition-none',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          {renderSidebar(closeMenu)}
        </aside>
      </div>

      {/* Barra superior (celular) */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-sidebar/85 px-4 py-3.5 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setOpenOnPath(location.pathname)}
          className="-ml-2 rounded-lg p-2 text-fg-muted hover:bg-muted hover:text-fg"
          aria-label="Abrir menu"
          aria-expanded={mobileOpen}
        >
          <Menu className="size-5" />
        </button>
        <Link to={homeTo}>
          <Logo />
        </Link>
        <div className="ml-auto">
          <ThemeToggle compact />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <Outlet />
      </main>
    </div>
  )
}

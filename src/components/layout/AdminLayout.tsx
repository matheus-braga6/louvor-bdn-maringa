import {
  CalendarDays,
  ExternalLink,
  Guitar,
  LayoutDashboard,
  LogOut,
  Music2,
  Users,
} from 'lucide-react'
import { Link } from 'react-router'
import { InstallAppButton } from '@/components/InstallAppButton'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useAuth } from '@/features/auth/auth-context'
import { AppShell, type ShellNavSection } from './AppShell'

const sections: ShellNavSection[] = [
  {
    items: [{ to: '/admin', label: 'Painel', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Gestão',
    items: [
      { to: '/admin/escalas', label: 'Escalas', icon: CalendarDays },
      { to: '/admin/membros', label: 'Membros', icon: Users },
      { to: '/admin/frentes', label: 'Frentes e funções', icon: Music2 },
      { to: '/admin/estudio', label: 'Estúdio', icon: Guitar },
    ],
  },
]

export function AdminLayout() {
  const { user, signOut } = useAuth()

  return (
    <AppShell
      homeTo="/admin"
      sections={sections}
      footer={
        <>
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg"
          >
            <ExternalLink className="size-4" />
            Ver escalas públicas
          </Link>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-muted/60 p-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent uppercase">
              {user?.email?.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-fg-subtle">Administrador</p>
              <p className="truncate text-sm text-fg">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="rounded-lg p-1.5 text-fg-muted hover:bg-surface hover:text-fg"
              title="Sair"
              aria-label="Sair"
            >
              <LogOut className="size-4" />
            </button>
          </div>
          <InstallAppButton />
          <ThemeToggle />
        </>
      }
    />
  )
}

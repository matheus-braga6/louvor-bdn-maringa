import {
  AudioLines,
  CalendarDays,
  Gauge,
  Guitar,
  Megaphone,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router'
import { InstallAppButton } from '@/components/InstallAppButton'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useAuth } from '@/features/auth/auth-context'
import { AppShell, type ShellNavSection } from './AppShell'

// Novas áreas para os membros (ensaios, estúdio...) entram aqui.
const sections: ShellNavSection[] = [
  {
    title: 'Ministério',
    items: [
      { to: '/', label: 'Escalas', icon: CalendarDays, end: true },
      { to: '/estudio', label: 'Estúdio', icon: Guitar },
      { to: '/equipes', label: 'Equipes', icon: Users },
      { to: '/recados', label: 'Recados', icon: Megaphone },
    ],
  },
  {
    title: 'Ferramentas',
    items: [
      { to: '/ferramentas/worship-live', label: 'Worship Live', icon: AudioLines },
      { to: '/ferramentas/afinador', label: 'Afinador', icon: Gauge },
    ],
  },
]

export function PublicLayout() {
  const { session } = useAuth()

  return (
    <AppShell
      homeTo="/"
      sections={sections}
      footer={
        <>
          {/* Logado: vai para o painel; senão, para o login */}
          <Link
            to={session ? '/admin' : '/login'}
            className="flex h-10 items-center gap-2 rounded-xl bg-muted px-4 text-sm font-semibold text-fg ring-1 ring-line transition-colors ring-inset hover:ring-line-strong"
          >
            <ShieldCheck className="size-4 text-accent" />
            Área da liderança
          </Link>
          <InstallAppButton />
          <ThemeToggle />
        </>
      }
    />
  )
}

import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import type { RosterPerson, RosterRole } from './roster'

/** Etiqueta da banda/frente com a cor dela. */
export function FrontChip({ name, color }: { name: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-fg-soft ring-1 ring-line ring-inset">
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
      {name}
    </span>
  )
}

type RosterListProps = {
  roles: RosterRole[]
  /** mostra funções vazias com "—" (vagas) */
  showEmpty?: boolean
  /** destaca nomes (busca "Procurar meu nome") */
  highlight?: (person: RosterPerson) => boolean
}

/** Equipe do evento: função → pessoas, com Líder/DM. */
export function RosterList({ roles, showEmpty = false, highlight }: RosterListProps) {
  const visible = showEmpty ? roles : roles.filter((r) => r.people.length > 0)
  if (visible.length === 0) {
    return <p className="text-sm text-fg-muted">Equipe ainda não definida.</p>
  }

  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map((role) => (
        <div key={role.id}>
          <dt className="text-xs text-fg-muted">{role.name}</dt>
          <dd className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-sm font-medium text-fg">
            {role.people.length === 0 && <span className="text-fg-subtle">—</span>}
            {role.people.map((person) => (
              <span key={person.id} className="inline-flex items-center gap-1.5">
                <span className={cn(highlight?.(person) && 'rounded bg-highlight/20 px-1')}>
                  {person.name}
                </span>
                {person.leader && <Badge tone="brand">Líder</Badge>}
                {person.director && <Badge tone="brand">DM</Badge>}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}

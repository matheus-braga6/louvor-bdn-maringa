import { Search, Users, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorAlert } from '@/components/ui/feedback'
import { Input } from '@/components/ui/form'
import { PageLoader } from '@/components/ui/Spinner'
import { displayName } from '@/features/members/api'
import { useRosterSources } from '@/features/schedules/api'
import { RosterList } from '@/features/schedules/components'
import { buildRoster } from '@/features/schedules/roster'
import { weekRotationOrder } from '@/features/schedules/rotation'
import { todayISO } from '@/lib/dates'
import { matchesSearch } from '@/lib/text'

/** Formação de cada banda/frente: funções, pessoas, líder e DM. */
export function TeamsPage() {
  const sources = useRosterSources()
  const [person, setPerson] = useState('')
  const searching = person.trim() !== ''
  const weekOrder = weekRotationOrder(todayISO())

  const teams = useMemo(() => {
    const data = sources.data
    if (!data) return []
    const members = new Map(data.members.map((m) => [m.id, m]))
    const nameOf = (id: string | null) => {
      const member = id ? members.get(id) : undefined
      return member ? displayName(member) : null
    }
    return data.fronts.map((front) => {
      // A formação da banda é a "equipe padrão" de qualquer evento dela
      const roles = buildRoster(
        { front_id: front.id, custom_roster: false, schedule_assignments: [] },
        data,
      )
      const people = new Set(roles.flatMap((r) => r.people.map((p) => p.id)))
      return {
        front,
        roles,
        count: people.size,
        leader: nameOf(front.leader_member_id),
        director: nameOf(front.music_director_member_id),
      }
    })
  }, [sources.data])

  const visible = searching
    ? teams.filter((t) =>
        t.roles.some((r) => r.people.some((p) => matchesSearch(p.searchText, person))),
      )
    : teams

  return (
    <>
      <PageHeader title="Equipes" description="Formação de cada banda e frente do ministério." />

      <div className="relative mb-6 w-full sm:w-64">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle" />
        <Input
          placeholder="Procurar meu nome"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          className="pr-9 pl-9"
        />
        {searching && (
          <button
            type="button"
            onClick={() => setPerson('')}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-fg-subtle hover:text-fg"
            aria-label="Limpar busca"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <ErrorAlert error={sources.error} className="mb-4" />

      {sources.isPending ? (
        <PageLoader />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searching ? 'Ninguém encontrado com esse nome' : 'Nenhuma equipe cadastrada'}
          description={searching ? 'Confira a grafia ou tente outro nome.' : undefined}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {visible.map(({ front, roles, count, leader, director }) => (
            <Card key={front.id} className="flex flex-col">
              <header className="border-b border-line px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: front.color }}
                  />
                  <h2 className="font-semibold text-fg">{front.name}</h2>
                  {front.rotation_order === weekOrder && (
                    <Badge tone="brand">Banda da semana</Badge>
                  )}
                </div>
                {front.description && (
                  <p className="mt-0.5 text-sm text-fg-muted">{front.description}</p>
                )}
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
                  <span>
                    {count} {count === 1 ? 'pessoa' : 'pessoas'}
                  </span>
                  {leader && (
                    <span>
                      Líder: <span className="font-medium text-fg-soft">{leader}</span>
                    </span>
                  )}
                  {director && (
                    <span>
                      DM: <span className="font-medium text-fg-soft">{director}</span>
                    </span>
                  )}
                </p>
              </header>
              <div className="px-5 py-4">
                <RosterList
                  roles={roles}
                  highlight={searching ? (p) => matchesSearch(p.searchText, person) : undefined}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}

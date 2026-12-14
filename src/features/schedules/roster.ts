import { displayName } from '@/features/members/api'
import type { RosterSources } from './api'

export type RosterPerson = {
  id: string
  /** nome exibido (apelido ou nome completo) */
  name: string
  /** nome completo + apelido, para a busca */
  searchText: string
  leader: boolean
  director: boolean
}
export type RosterRole = { id: string; name: string; people: RosterPerson[] }

type RosterEvent = {
  front_id: string | null
  custom_roster: boolean
  schedule_assignments: { role_id: string; member_id: string }[]
}

/**
 * Equipe de um evento, por função da banda/frente responsável.
 * Padrão: formação atual da banda (só membros ativos).
 * Equipe editada (custom_roster): as pessoas definidas só para este evento.
 */
export function buildRoster(event: RosterEvent, sources: RosterSources): RosterRole[] {
  const front = sources.fronts.find((f) => f.id === event.front_id)
  if (!front) return []

  const members = new Map(sources.members.map((m) => [m.id, m]))
  const pairs = event.custom_roster ? event.schedule_assignments : sources.memberRoles

  return front.ministry_roles.map((role) => ({
    id: role.id,
    name: role.name,
    people: pairs
      .filter((p) => p.role_id === role.id)
      .map((p) => members.get(p.member_id))
      .filter((m): m is NonNullable<typeof m> => !!m && (event.custom_roster || m.active))
      .map((m) => ({
        id: m.id,
        name: displayName(m),
        searchText: `${m.full_name} ${m.nickname ?? ''}`,
        leader: front.leader_member_id === m.id,
        director: front.music_director_member_id === m.id,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }))
}

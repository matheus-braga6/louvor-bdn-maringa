import { Mail, Phone, Plus, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorAlert } from '@/components/ui/feedback'
import { Input, Select } from '@/components/ui/form'
import { PageLoader } from '@/components/ui/Spinner'
import { useFronts } from '@/features/ministry/api'
import { matchesSearch, normalize } from '@/lib/text'
import { useMembers, type MemberWithRoles } from './api'
import { MemberFormModal } from './MemberFormModal'

type StatusFilter = 'active' | 'inactive' | 'all'

export function MembersPage() {
  const members = useMembers()
  const fronts = useFronts()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('active')
  const [roleFilter, setRoleFilter] = useState('')
  const [editing, setEditing] = useState<MemberWithRoles | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const roleNames = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>()
    for (const front of fronts.data ?? []) {
      for (const role of front.ministry_roles)
        map.set(role.id, { name: role.name, color: front.color })
    }
    return map
  }, [fronts.data])

  const filtered = useMemo(() => {
    const term = normalize(search.trim())
    return (members.data ?? []).filter((member) => {
      if (status === 'active' && !member.active) return false
      if (status === 'inactive' && member.active) return false
      if (roleFilter && !member.member_roles.some((r) => r.role_id === roleFilter)) return false
      if (!term) return true
      return matchesSearch(`${member.full_name} ${member.nickname ?? ''}`, term)
    })
  }, [members.data, search, status, roleFilter])

  function openForm(member: MemberWithRoles | null) {
    setEditing(member)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Membros"
        description="Cadastro do ministério e funções que cada pessoa exerce."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus className="size-4" />
            Novo membro
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle" />
          <Input
            placeholder="Buscar por nome"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-auto"
          aria-label="Filtrar por função"
        >
          <option value="">Todas as funções</option>
          {(fronts.data ?? []).map((front) => (
            <optgroup key={front.id} label={front.name}>
              {front.ministry_roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          className="w-auto"
          aria-label="Filtrar por situação"
        >
          <option value="active">Ativos</option>
          <option value="inactive">Inativos</option>
          <option value="all">Todos</option>
        </Select>
      </div>

      <ErrorAlert error={members.error ?? fronts.error} className="mb-4" />

      {members.isPending ? (
        <PageLoader />
      ) : members.data?.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum membro cadastrado"
          description="Comece cadastrando as pessoas do ministério e as funções de cada uma."
          action={
            <Button onClick={() => openForm(null)}>
              <Plus className="size-4" />
              Cadastrar membro
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-muted text-xs tracking-wide text-fg-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Nome</th>
                  <th className="px-4 py-3 font-medium">Funções</th>
                  <th className="px-4 py-3 font-medium">Contato</th>
                  <th className="px-4 py-3 font-medium">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((member) => (
                  <tr
                    key={member.id}
                    onClick={() => openForm(member)}
                    className="cursor-pointer transition-colors hover:bg-muted"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-fg">{member.full_name}</p>
                      {member.nickname && (
                        <p className="text-xs text-fg-muted">“{member.nickname}”</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-md flex-wrap gap-1">
                        {member.member_roles.map(({ role_id }) => {
                          const role = roleNames.get(role_id)
                          if (!role) return null
                          return (
                            <Badge key={role_id}>
                              <span
                                className="size-1.5 rounded-full"
                                style={{ backgroundColor: role.color }}
                              />
                              {role.name}
                            </Badge>
                          )
                        })}
                        {member.member_roles.length === 0 && (
                          <span className="text-xs text-fg-subtle">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-fg-soft">
                      {member.phone && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="size-3.5 text-fg-subtle" />
                          {member.phone}
                        </p>
                      )}
                      {member.email && (
                        <p className="flex items-center gap-1.5">
                          <Mail className="size-3.5 text-fg-subtle" />
                          {member.email}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {member.active ? <Badge tone="success">Ativo</Badge> : <Badge>Inativo</Badge>}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-fg-muted">
                      Nenhum membro encontrado com esses filtros.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-2.5 text-xs text-fg-muted">
            {filtered.length} de {members.data?.length ?? 0} membros
          </p>
        </Card>
      )}

      <MemberFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        member={editing}
        fronts={fronts.data ?? []}
      />
    </>
  )
}

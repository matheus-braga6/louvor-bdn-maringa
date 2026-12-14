import { Music2, Pencil, Plus, Trash2, UserPlus } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorAlert } from '@/components/ui/feedback'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/form'
import { PageLoader } from '@/components/ui/Spinner'
import { displayName, useMembers, type MemberWithRoles } from '@/features/members/api'
import type { MinistryFront, MinistryRole } from '@/types'
import { useDeleteFront, useDeleteRole, useFronts, useSaveRole, type FrontWithRoles } from './api'
import { FrontFormModal, RoleFormModal, RoleMembersModal } from './modals'

export function MinistryPage() {
  const fronts = useFronts()
  const members = useMembers()
  const deleteFront = useDeleteFront()
  const deleteRole = useDeleteRole()

  const [frontModal, setFrontModal] = useState<{ open: boolean; front: MinistryFront | null }>({
    open: false,
    front: null,
  })
  const [roleModal, setRoleModal] = useState<{ open: boolean; role: MinistryRole | null }>({
    open: false,
    role: null,
  })
  const [membersModal, setMembersModal] = useState<{
    open: boolean
    role: MinistryRole | null
    frontId: string | null
  }>({ open: false, role: null, frontId: null })

  // role_id -> membros ativos habilitados
  const membersByRole = useMemo(() => {
    const map = new Map<string, MemberWithRoles[]>()
    for (const member of members.data ?? []) {
      if (!member.active) continue
      for (const { role_id } of member.member_roles) {
        map.set(role_id, [...(map.get(role_id) ?? []), member])
      }
    }
    return map
  }, [members.data])

  const nextSortOrder = (fronts.data?.length ?? 0) + 1

  async function handleDeleteFront(front: FrontWithRoles) {
    const ok = window.confirm(
      `Excluir a frente “${front.name}” e todas as suas funções? Isso não pode ser desfeito.`,
    )
    if (ok) deleteFront.mutate(front.id)
  }

  async function handleDeleteRole(role: MinistryRole) {
    if (window.confirm(`Excluir a função “${role.name}”?`)) deleteRole.mutate(role.id)
  }

  return (
    <>
      <PageHeader
        title="Frentes e funções"
        description="Organize as frentes do ministério e distribua as pessoas em cada função."
        actions={
          <Button onClick={() => setFrontModal({ open: true, front: null })}>
            <Plus className="size-4" />
            Nova frente
          </Button>
        }
      />

      <ErrorAlert
        error={fronts.error ?? members.error ?? deleteFront.error ?? deleteRole.error}
        className="mb-4"
      />

      {fronts.isPending ? (
        <PageLoader />
      ) : fronts.data?.length === 0 ? (
        <EmptyState
          icon={Music2}
          title="Nenhuma frente cadastrada"
          description="Crie frentes como Vocal, Banda, Som e Mídia, e depois as funções de cada uma."
          action={
            <Button onClick={() => setFrontModal({ open: true, front: null })}>
              <Plus className="size-4" />
              Criar frente
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {fronts.data?.map((front) => (
            <Card key={front.id} className="flex flex-col overflow-hidden">
              <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1.5 size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: front.color }}
                  />
                  <div>
                    <h2 className="font-semibold text-fg">{front.name}</h2>
                    {front.description && (
                      <p className="text-sm text-fg-muted">{front.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <IconButton
                    label="Editar frente"
                    onClick={() => setFrontModal({ open: true, front })}
                  >
                    <Pencil className="size-4" />
                  </IconButton>
                  <IconButton label="Excluir frente" onClick={() => handleDeleteFront(front)}>
                    <Trash2 className="size-4" />
                  </IconButton>
                </div>
              </header>

              <ul className="flex-1 divide-y divide-line">
                {front.ministry_roles.map((role) => {
                  const people = membersByRole.get(role.id) ?? []
                  return (
                    <li key={role.id} className="group px-5 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium text-fg">
                          {role.name}
                          <span className="ml-2 text-xs font-normal text-fg-subtle">
                            {people.length} {people.length === 1 ? 'pessoa' : 'pessoas'}
                          </span>
                        </p>
                        <div className="flex gap-1">
                          <IconButton
                            label="Definir membros"
                            onClick={() => setMembersModal({ open: true, role, frontId: front.id })}
                          >
                            <UserPlus className="size-4" />
                          </IconButton>
                          <IconButton
                            label="Renomear função"
                            onClick={() => setRoleModal({ open: true, role })}
                          >
                            <Pencil className="size-4" />
                          </IconButton>
                          <IconButton label="Excluir função" onClick={() => handleDeleteRole(role)}>
                            <Trash2 className="size-4" />
                          </IconButton>
                        </div>
                      </div>
                      {people.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm text-fg-muted">
                          {people.map((member) => (
                            <span key={member.id} className="inline-flex items-center gap-1.5">
                              {displayName(member)}
                              {front.leader_member_id === member.id && (
                                <Badge tone="brand">Líder</Badge>
                              )}
                              {front.music_director_member_id === member.id && (
                                <Badge tone="brand">DM</Badge>
                              )}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-warning">Ninguém habilitado ainda.</p>
                      )}
                    </li>
                  )
                })}
              </ul>

              <AddRoleForm front={front} />
            </Card>
          ))}
        </div>
      )}

      <FrontFormModal
        open={frontModal.open}
        front={frontModal.front}
        nextSortOrder={nextSortOrder}
        onClose={() => setFrontModal((s) => ({ ...s, open: false }))}
      />
      <RoleFormModal
        open={roleModal.open}
        role={roleModal.role}
        onClose={() => setRoleModal((s) => ({ ...s, open: false }))}
      />
      <RoleMembersModal
        open={membersModal.open}
        role={membersModal.role}
        front={fronts.data?.find((f) => f.id === membersModal.frontId) ?? null}
        members={members.data ?? []}
        onClose={() => setMembersModal((s) => ({ ...s, open: false }))}
      />
    </>
  )
}

function AddRoleForm({ front }: { front: FrontWithRoles }) {
  const saveRole = useSaveRole()
  const [name, setName] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    try {
      await saveRole.mutateAsync({
        values: { front_id: front.id, name: trimmed, sort_order: front.ministry_roles.length + 1 },
      })
      setName('')
    } catch {
      // exibido via saveRole.error
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-line bg-muted/60 px-5 py-3 first:border-t-0"
    >
      <div className="flex gap-2">
        <Input
          placeholder="Nova função (ex.: Teclado)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" variant="secondary" loading={saveRole.isPending}>
          <Plus className="size-4" />
          Adicionar
        </Button>
      </div>
      <ErrorAlert error={saveRole.error} className="mt-2" />
    </form>
  )
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="rounded-lg p-1.5 text-fg-subtle transition-colors hover:bg-muted hover:text-fg-soft"
    >
      {children}
    </button>
  )
}

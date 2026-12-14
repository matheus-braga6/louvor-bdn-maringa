import { Search } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorAlert } from '@/components/ui/feedback'
import { Checkbox, Field, Input, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { displayName, type MemberWithRoles } from '@/features/members/api'
import { cn } from '@/lib/cn'
import { matchesSearch, normalize } from '@/lib/text'
import type { MinistryFront, MinistryRole, TablesUpdate } from '@/types'
import {
  useSaveFront,
  useSaveRole,
  useSetRoleMembers,
  useUpdateFront,
  type FrontWithRoles,
} from './api'

const FRONT_COLORS = [
  '#db2777',
  '#4338ca',
  '#0d9488',
  '#d97706',
  '#7c3aed',
  '#0284c7',
  '#16a34a',
  '#475569',
]

// ---------------------------------------------------------------------------
// Frente
// ---------------------------------------------------------------------------

type FrontFormModalProps = {
  open: boolean
  onClose: () => void
  front: MinistryFront | null
  nextSortOrder: number
}

export function FrontFormModal({ open, onClose, front, nextSortOrder }: FrontFormModalProps) {
  const saveFront = useSaveFront()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={front ? 'Editar frente' : 'Nova frente'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="front-form" loading={saveFront.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <FrontForm
        front={front}
        error={saveFront.error}
        onSubmit={async (values) => {
          await saveFront.mutateAsync({
            id: front?.id,
            values: { ...values, sort_order: front?.sort_order ?? nextSortOrder },
          })
          onClose()
        }}
      />
    </Modal>
  )
}

type FrontValues = {
  name: string
  description: string | null
  color: string
  has_leader: boolean
  has_music_director: boolean
  // Ao desmarcar o cargo, quem estava nele sai junto
  leader_member_id?: null
  music_director_member_id?: null
}

function FrontForm({
  front,
  error,
  onSubmit,
}: {
  front: MinistryFront | null
  error: unknown
  onSubmit: (values: FrontValues) => Promise<void>
}) {
  const [name, setName] = useState(front?.name ?? '')
  const [description, setDescription] = useState(front?.description ?? '')
  const [color, setColor] = useState(front?.color ?? FRONT_COLORS[0])
  const [hasLeader, setHasLeader] = useState(front?.has_leader ?? true)
  const [hasMusicDirector, setHasMusicDirector] = useState(front?.has_music_director ?? false)
  // A cor atual da frente aparece entre as opções mesmo se não estiver na paleta
  const colors = FRONT_COLORS.includes(color) ? FRONT_COLORS : [color, ...FRONT_COLORS]

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
        color,
        has_leader: hasLeader,
        has_music_director: hasMusicDirector,
        ...(!hasLeader && { leader_member_id: null }),
        ...(!hasMusicDirector && { music_director_member_id: null }),
      })
    } catch {
      // exibido via `error`
    }
  }

  return (
    <form id="front-form" onSubmit={handleSubmit} className="space-y-4">
      <Field label="Nome" htmlFor="front_name" required>
        <Input
          id="front_name"
          required
          placeholder="Ex.: Banda"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label="Descrição" htmlFor="front_description">
        <Textarea
          id="front_description"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Field label="Cor">
        <div className="flex flex-wrap gap-2">
          {colors.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setColor(option)}
              className="size-8 rounded-full ring-offset-2 ring-offset-surface transition data-[selected=true]:ring-2 data-[selected=true]:ring-fg"
              data-selected={color === option}
              style={{ backgroundColor: option }}
              aria-label={`Cor ${option}`}
            />
          ))}
        </div>
      </Field>
      <Field label="Liderança">
        <div className="space-y-2">
          <Checkbox
            label="Tem líder"
            checked={hasLeader}
            onChange={(e) => setHasLeader(e.target.checked)}
          />
          <Checkbox
            label="Tem diretor musical (DM)"
            checked={hasMusicDirector}
            onChange={(e) => setHasMusicDirector(e.target.checked)}
          />
        </div>
      </Field>
      <ErrorAlert error={error} />
    </form>
  )
}

// ---------------------------------------------------------------------------
// Função (renomear)
// ---------------------------------------------------------------------------

type RoleFormModalProps = {
  open: boolean
  onClose: () => void
  role: MinistryRole | null
}

export function RoleFormModal({ open, onClose, role }: RoleFormModalProps) {
  const saveRole = useSaveRole()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar função"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="role-form" loading={saveRole.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      {role && (
        <RoleForm
          role={role}
          error={saveRole.error}
          onSubmit={async (name) => {
            await saveRole.mutateAsync({
              id: role.id,
              values: { front_id: role.front_id, name, sort_order: role.sort_order },
            })
            onClose()
          }}
        />
      )}
    </Modal>
  )
}

function RoleForm({
  role,
  error,
  onSubmit,
}: {
  role: MinistryRole
  error: unknown
  onSubmit: (name: string) => Promise<void>
}) {
  const [name, setName] = useState(role.name)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await onSubmit(name.trim())
    } catch {
      // exibido via `error`
    }
  }

  return (
    <form id="role-form" onSubmit={handleSubmit} className="space-y-4">
      <Field label="Nome da função" htmlFor="role_name" required>
        <Input id="role_name" required value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <ErrorAlert error={error} />
    </form>
  )
}

// ---------------------------------------------------------------------------
// Membros habilitados em uma função
// ---------------------------------------------------------------------------

type RoleMembersModalProps = {
  open: boolean
  onClose: () => void
  role: MinistryRole | null
  front: FrontWithRoles | null
  members: MemberWithRoles[]
}

type Leadership = { leaderId: string | null; directorId: string | null }

export function RoleMembersModal({ open, onClose, role, front, members }: RoleMembersModalProps) {
  const setRoleMembers = useSetRoleMembers()
  const updateFront = useUpdateFront()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={role && front ? `${front.name} · ${role.name}` : ''}
      description="Quem está habilitado a exercer esta função."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="role-members-form"
            loading={setRoleMembers.isPending || updateFront.isPending}
          >
            Salvar
          </Button>
        </>
      }
    >
      {role && front && (
        <RoleMembersForm
          role={role}
          front={front}
          members={members}
          error={setRoleMembers.error ?? updateFront.error}
          onSubmit={async (memberIds, { leaderId, directorId }) => {
            await setRoleMembers.mutateAsync({ roleId: role.id, memberIds })
            // Só grava liderança se mudou (a pessoa já tem função na frente nesse ponto).
            const changes: TablesUpdate<'ministry_fronts'> = {}
            if (leaderId !== front.leader_member_id) changes.leader_member_id = leaderId
            if (directorId !== front.music_director_member_id) {
              changes.music_director_member_id = directorId
            }
            if (Object.keys(changes).length > 0) {
              await updateFront.mutateAsync({ id: front.id, values: changes })
            }
            onClose()
          }}
        />
      )}
    </Modal>
  )
}

function TagToggle({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 transition-colors ring-inset',
        active
          ? 'bg-accent-soft text-accent ring-accent/40'
          : 'text-fg-subtle ring-line hover:text-fg-soft',
      )}
    >
      {children}
    </button>
  )
}

function RoleMembersForm({
  role,
  front,
  members,
  error,
  onSubmit,
}: {
  role: MinistryRole
  front: FrontWithRoles
  members: MemberWithRoles[]
  error: unknown
  onSubmit: (memberIds: string[], leadership: Leadership) => Promise<void>
}) {
  const [selected, setSelected] = useState<Set<string>>(
    () =>
      new Set(
        members.filter((m) => m.member_roles.some((r) => r.role_id === role.id)).map((m) => m.id),
      ),
  )
  const [search, setSearch] = useState('')
  const [leaderId, setLeaderId] = useState(front.leader_member_id)
  const [directorId, setDirectorId] = useState(front.music_director_member_id)

  const frontRoleIds = new Set(front.ministry_roles.map((r) => r.id))
  const memberById = new Map(members.map((m) => [m.id, m]))

  /** A pessoa também tem outra função nesta frente? */
  function hasOtherRoleInFront(id: string) {
    return !!memberById
      .get(id)
      ?.member_roles.some((r) => r.role_id !== role.id && frontRoleIds.has(r.role_id))
  }

  // Líder/DM atual que não está nesta função (para dar contexto)
  const outsideLeaders = [
    front.has_leader && leaderId && !selected.has(leaderId) && { label: 'Líder', id: leaderId },
    front.has_music_director &&
      directorId &&
      !selected.has(directorId) && { label: 'DM', id: directorId },
  ].filter((item): item is { label: string; id: string } => !!item)

  // Inativos só aparecem se já estiverem habilitados (para poder desmarcar).
  const visible = useMemo(() => {
    const term = normalize(search.trim())
    return members.filter(
      (m) =>
        (m.active || selected.has(m.id)) &&
        (!term || matchesSearch(`${m.full_name} ${m.nickname ?? ''}`, term)),
    )
  }, [members, search, selected])

  function toggle(id: string) {
    const removing = selected.has(id)
    // Quem sai da função e não tem outra na frente deixa de ser líder/DM
    if (removing && !hasOtherRoleInFront(id)) {
      if (leaderId === id) setLeaderId(null)
      if (directorId === id) setDirectorId(null)
    }
    setSelected((current) => {
      const next = new Set(current)
      if (removing) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await onSubmit([...selected], { leaderId, directorId })
    } catch {
      // exibido via `error`
    }
  }

  return (
    <form id="role-members-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle" />
        <Input
          placeholder="Buscar membro"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <p className="text-xs text-fg-muted">{selected.size} selecionado(s)</p>
      {outsideLeaders.length > 0 && (
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-fg-muted">
          {outsideLeaders
            .map(({ label, id }) => {
              const m = memberById.get(id)
              return `${label} atual: ${m ? displayName(m) : '—'}`
            })
            .join(' · ')}
          . Marcar outra pessoa aqui substitui.
        </p>
      )}
      <div className="max-h-80 space-y-1 overflow-y-auto pr-1">
        {visible.map((member) => (
          <div key={member.id} className="flex min-h-8 items-center justify-between gap-3">
            <Checkbox
              checked={selected.has(member.id)}
              onChange={() => toggle(member.id)}
              label={
                <>
                  {member.full_name}
                  {!member.active && <span className="ml-1 text-xs text-fg-subtle">(inativo)</span>}
                </>
              }
            />
            {selected.has(member.id) && (
              <div className="flex shrink-0 gap-1.5">
                {front.has_leader && (
                  <TagToggle
                    active={leaderId === member.id}
                    onClick={() => setLeaderId(leaderId === member.id ? null : member.id)}
                  >
                    Líder
                  </TagToggle>
                )}
                {front.has_music_director && (
                  <TagToggle
                    active={directorId === member.id}
                    onClick={() => setDirectorId(directorId === member.id ? null : member.id)}
                  >
                    DM
                  </TagToggle>
                )}
              </div>
            )}
          </div>
        ))}
        {visible.length === 0 && (
          <p className="py-4 text-center text-sm text-fg-muted">Nenhum membro encontrado.</p>
        )}
      </div>
      <ErrorAlert error={error} />
    </form>
  )
}

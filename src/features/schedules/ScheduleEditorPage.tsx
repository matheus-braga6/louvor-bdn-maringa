import {
  ArrowLeft,
  CalendarX,
  Clock,
  Eye,
  EyeOff,
  Pencil,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorAlert } from '@/components/ui/feedback'
import { Select } from '@/components/ui/form'
import { PageLoader } from '@/components/ui/Spinner'
import { displayName, useMembers, type MemberWithRoles } from '@/features/members/api'
import { formatDateLong, formatTime, formatTimeRange } from '@/lib/dates'
import type { ScheduleAssignment } from '@/types'
import {
  useAddAssignment,
  useCustomizeRoster,
  useDeleteSchedule,
  useRemoveAssignment,
  useResetRoster,
  useRosterSources,
  useSchedule,
  useUpdateSchedule,
} from './api'
import { FrontChip, RosterList } from './components'
import { buildRoster } from './roster'
import { ScheduleFormModal } from './ScheduleFormModal'
import { ScheduleStatusBadge } from './ScheduleStatusBadge'

export function ScheduleEditorPage() {
  const { scheduleId = '' } = useParams()
  const navigate = useNavigate()
  const schedule = useSchedule(scheduleId)
  const sources = useRosterSources()
  const members = useMembers()
  const updateSchedule = useUpdateSchedule()
  const deleteSchedule = useDeleteSchedule()
  const customizeRoster = useCustomizeRoster()
  const resetRoster = useResetRoster()
  const [editOpen, setEditOpen] = useState(false)

  if (schedule.isPending || sources.isPending || members.isPending) return <PageLoader />

  const loadError = schedule.error ?? sources.error ?? members.error
  if (loadError || !sources.data || !members.data) return <ErrorAlert error={loadError} />

  if (!schedule.data) {
    return (
      <EmptyState
        icon={CalendarX}
        title="Evento não encontrado"
        description="Ele pode ter sido excluído."
        action={
          <Link to="/admin/escalas" className="text-sm font-medium text-accent hover:underline">
            Voltar para escalas
          </Link>
        }
      />
    )
  }

  const current = schedule.data
  const roster = sources.data
  const front = roster.fronts.find((f) => f.id === current.front_id)
  const roles = buildRoster(current, roster)
  const isPublished = current.status === 'published'

  async function handleDelete() {
    if (!window.confirm('Excluir este evento? Isso não pode ser desfeito.')) return
    await deleteSchedule.mutateAsync(current.id)
    navigate('/admin/escalas', { replace: true })
  }

  function handleCustomize() {
    // Parte da formação atual da banda
    const entries = roles.flatMap((role) =>
      role.people.map((person) => ({ role_id: role.id, member_id: person.id })),
    )
    customizeRoster.mutate({ scheduleId: current.id, entries })
  }

  function handleReset() {
    const ok = window.confirm(
      'Voltar à formação da banda? As trocas feitas neste evento serão descartadas.',
    )
    if (ok) resetRoster.mutate(current.id)
  }

  return (
    <>
      <Link
        to="/admin/escalas"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
      >
        <ArrowLeft className="size-4" />
        Escalas
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{current.title}</h1>
            <ScheduleStatusBadge status={current.status} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
            <span className="first-letter:uppercase">{formatDateLong(current.event_date)}</span>
            {current.event_time && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" />
                {formatTimeRange(current.event_time, current.end_time)}
              </span>
            )}
            {current.arrival_time && <span>· chegada {formatTime(current.arrival_time)}</span>}
          </p>
          {front && (
            <div className="mt-2">
              <FrontChip name={front.name} color={front.color} />
            </div>
          )}
          {current.notes && (
            <p className="mt-3 max-w-2xl text-sm whitespace-pre-line text-fg-soft">
              {current.notes}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
            Editar dados
          </Button>
          <Button
            variant="secondary"
            loading={updateSchedule.isPending}
            onClick={() =>
              updateSchedule.mutate({
                id: current.id,
                values: { status: isPublished ? 'draft' : 'published' },
              })
            }
          >
            {isPublished ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            {isPublished ? 'Despublicar' : 'Publicar'}
          </Button>
          <Button
            variant="danger"
            onClick={handleDelete}
            loading={deleteSchedule.isPending}
            aria-label="Excluir evento"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <ErrorAlert
        error={
          updateSchedule.error ?? deleteSchedule.error ?? customizeRoster.error ?? resetRoster.error
        }
        className="mb-4"
      />

      {!isPublished && (
        <p className="mb-5 rounded-xl bg-warning/10 px-4 py-2.5 text-sm text-warning ring-1 ring-warning/25">
          Rascunho: este evento não aparece na consulta pública.
        </p>
      )}

      <Card>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-fg">
              <Users className="size-4 text-accent" />
              Equipe
              {current.custom_roster && <Badge tone="brand">Editada neste evento</Badge>}
            </h2>
            <p className="mt-0.5 text-sm text-fg-muted">
              {!front
                ? 'Defina a banda/frente responsável em "Editar dados".'
                : current.custom_roster
                  ? 'Trocas valem só para este evento.'
                  : `Formação atual da ${front.name} (Frentes e funções).`}
            </p>
          </div>
          {front &&
            (current.custom_roster ? (
              <Button variant="secondary" onClick={handleReset} loading={resetRoster.isPending}>
                <RotateCcw className="size-4" />
                Voltar à formação da banda
              </Button>
            ) : (
              <Button onClick={handleCustomize} loading={customizeRoster.isPending}>
                <Pencil className="size-4" />
                Editar participantes
              </Button>
            ))}
        </header>

        {front && (
          <div className="px-5 py-4">
            {current.custom_roster ? (
              <ul className="divide-y divide-line">
                {front.ministry_roles.map((role) => (
                  <RoleSlot
                    key={role.id}
                    scheduleId={current.id}
                    role={role}
                    assignments={current.schedule_assignments.filter((a) => a.role_id === role.id)}
                    allAssignments={current.schedule_assignments}
                    members={members.data}
                    roleNames={new Map(front.ministry_roles.map((r) => [r.id, r.name]))}
                    leaderId={front.leader_member_id}
                    directorId={front.music_director_member_id}
                  />
                ))}
              </ul>
            ) : (
              <RosterList roles={roles} showEmpty />
            )}
          </div>
        )}
      </Card>

      <ScheduleFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        schedule={current}
        fronts={roster.fronts}
        saving={updateSchedule.isPending}
        error={updateSchedule.error}
        onSubmit={async (values) => {
          await updateSchedule.mutateAsync({
            id: current.id,
            values,
            resetRoster: current.custom_roster && values.front_id !== current.front_id,
          })
          setEditOpen(false)
        }}
      />
    </>
  )
}

type RoleSlotProps = {
  scheduleId: string
  role: { id: string; name: string }
  assignments: ScheduleAssignment[]
  allAssignments: ScheduleAssignment[]
  members: MemberWithRoles[]
  roleNames: Map<string, string>
  leaderId: string | null
  directorId: string | null
}

/** Uma função da equipe editada: pessoas escaladas + escolher quem adicionar. */
function RoleSlot({
  scheduleId,
  role,
  assignments,
  allAssignments,
  members,
  roleNames,
  leaderId,
  directorId,
}: RoleSlotProps) {
  const addAssignment = useAddAssignment()
  const removeAssignment = useRemoveAssignment()
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const assignedIds = new Set(assignments.map((a) => a.member_id))
  const available = members.filter((m) => m.active && !assignedIds.has(m.id))
  const qualified = available.filter((m) => m.member_roles.some((r) => r.role_id === role.id))
  const others = available.filter((m) => !m.member_roles.some((r) => r.role_id === role.id))

  /** "Fulano (já em: Violão)" quando a pessoa já tem outra função neste evento */
  function optionLabel(member: MemberWithRoles) {
    const elsewhere = allAssignments
      .filter((a) => a.member_id === member.id)
      .map((a) => roleNames.get(a.role_id) ?? '?')
    return elsewhere.length
      ? `${displayName(member)} (já em: ${elsewhere.join(', ')})`
      : displayName(member)
  }

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="w-32 shrink-0 text-sm font-medium text-fg-soft">{role.name}</p>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {assignments.map((assignment) => {
            const member = memberById.get(assignment.member_id)
            const name = member ? displayName(member) : 'Membro removido'
            return (
              <span
                key={assignment.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft py-1 pr-1 pl-3 text-sm font-medium text-accent ring-1 ring-accent/25"
              >
                {name}
                {assignment.member_id === leaderId && <span className="text-xs">· Líder</span>}
                {assignment.member_id === directorId && <span className="text-xs">· DM</span>}
                <button
                  type="button"
                  onClick={() => removeAssignment.mutate(assignment.id)}
                  disabled={removeAssignment.isPending}
                  className="rounded-full p-0.5 opacity-60 hover:bg-fg/10 hover:opacity-100"
                  aria-label={`Remover ${name} de ${role.name}`}
                >
                  <X className="size-3.5" />
                </button>
              </span>
            )
          })}

          <div className="w-44">
            <Select
              value=""
              disabled={addAssignment.isPending}
              onChange={(e) => {
                if (e.target.value) {
                  addAssignment.mutate({
                    schedule_id: scheduleId,
                    role_id: role.id,
                    member_id: e.target.value,
                  })
                }
              }}
              aria-label={`Adicionar pessoa em ${role.name}`}
            >
              <option value="">{assignments.length ? '+ Adicionar' : 'Escolher…'}</option>
              {qualified.length > 0 && (
                <optgroup label="Habilitados nesta função">
                  {qualified.map((m) => (
                    <option key={m.id} value={m.id}>
                      {optionLabel(m)}
                    </option>
                  ))}
                </optgroup>
              )}
              {others.length > 0 && (
                <optgroup label="Outros membros ativos">
                  {others.map((m) => (
                    <option key={m.id} value={m.id}>
                      {optionLabel(m)}
                    </option>
                  ))}
                </optgroup>
              )}
            </Select>
          </div>
        </div>
      </div>
      <ErrorAlert error={addAssignment.error ?? removeAssignment.error} className="mt-2" />
    </li>
  )
}

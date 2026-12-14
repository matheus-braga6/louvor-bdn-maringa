import { ChevronRight, Clock, Music2, Plus, UserCheck, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Card } from '@/components/ui/Card'
import { ErrorAlert } from '@/components/ui/feedback'
import { Spinner } from '@/components/ui/Spinner'
import { useMembers } from '@/features/members/api'
import { useFronts } from '@/features/ministry/api'
import { useUpcomingSchedules } from '@/features/schedules/api'
import { FrontChip } from '@/features/schedules/components'
import { DateBlock } from '@/features/schedules/DateBlock'
import { ScheduleStatusBadge } from '@/features/schedules/ScheduleStatusBadge'
import { formatTime, formatTimeRange, todayISO } from '@/lib/dates'

export function DashboardPage() {
  const members = useMembers()
  const fronts = useFronts()
  const upcoming = useUpcomingSchedules(8)
  const today = todayISO()

  const totalMembers = members.data?.length
  const activeMembers = members.data?.filter((m) => m.active).length
  const roleCount = fronts.data?.reduce((sum, f) => sum + f.ministry_roles.length, 0)
  const inactive =
    totalMembers !== undefined && activeMembers !== undefined
      ? totalMembers - activeMembers
      : undefined

  return (
    <>
      <PageHeader title="Painel" description="Visão geral do ministério de louvor." />

      <ErrorAlert error={members.error ?? fronts.error ?? upcoming.error} className="mb-4" />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Users}
          label="Membros"
          value={totalMembers}
          detail={inactive ? `${inactive} inativo(s)` : undefined}
          to="/admin/membros"
        />
        <StatCard
          icon={UserCheck}
          label="Membros ativos"
          value={activeMembers}
          to="/admin/membros"
        />
        <StatCard
          icon={Music2}
          label="Funções cadastradas"
          value={roleCount}
          detail={fronts.data ? `em ${fronts.data.length} frentes` : undefined}
          to="/admin/frentes"
        />
      </div>

      <Card className="mt-6">
        <header className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="font-semibold">Próximas escalas</h2>
          <Link
            to="/admin/escalas"
            className="flex items-center gap-1 text-sm font-medium text-accent hover:underline"
          >
            <Plus className="size-4" />
            Nova
          </Link>
        </header>
        {upcoming.isPending ? (
          <div className="flex justify-center py-10 text-fg-subtle">
            <Spinner />
          </div>
        ) : upcoming.data?.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-fg-muted">
            Nenhuma escala futura cadastrada.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {upcoming.data?.map((schedule) => {
              return (
                <li key={schedule.id}>
                  <Link
                    to={`/admin/escalas/${schedule.id}`}
                    className="flex items-center gap-4 px-5 py-3 hover:bg-muted"
                  >
                    <DateBlock
                      date={schedule.event_date}
                      highlight={schedule.event_date === today}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{schedule.title}</p>
                      <p className="flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
                        {schedule.event_time && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5" />
                            {formatTimeRange(schedule.event_time, schedule.end_time)}
                          </span>
                        )}
                        {schedule.arrival_time && (
                          <span>· chegada {formatTime(schedule.arrival_time)}</span>
                        )}
                      </p>
                    </div>
                    {schedule.front && (
                      <span className="hidden sm:block">
                        <FrontChip name={schedule.front.name} color={schedule.front.color} />
                      </span>
                    )}
                    {schedule.status === 'draft' && (
                      <ScheduleStatusBadge status={schedule.status} />
                    )}
                    <ChevronRight className="size-4 shrink-0 text-fg-subtle" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </>
  )
}

type StatCardProps = {
  icon: LucideIcon
  label: string
  value: number | undefined
  detail?: string
  to: string
}

/** Cards do topo: todos com a mesma altura, com ou sem a linha de detalhe. */
function StatCard({ icon: Icon, label, value, detail, to }: StatCardProps) {
  return (
    <Link to={to} className="block h-full">
      <Card className="flex h-full flex-col p-5 transition-colors hover:border-line-strong">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-accent-soft p-2 text-accent">
            <Icon className="size-5" />
          </div>
          <p className="text-sm text-fg-muted">{label}</p>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight">{value ?? '–'}</p>
        <p className="mt-1 min-h-4 text-xs text-fg-muted">{detail}</p>
      </Card>
    </Link>
  )
}

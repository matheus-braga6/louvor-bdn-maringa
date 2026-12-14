import { CalendarDays, ChevronRight, Clock, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { MonthNavigator } from '@/components/MonthNavigator'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorAlert } from '@/components/ui/feedback'
import { PageLoader } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'
import {
  currentMonth,
  formatDayMonth,
  formatTime,
  formatTimeRange,
  monthRange,
  todayISO,
} from '@/lib/dates'
import { useCreateSchedule, useRosterSources, useSchedules } from './api'
import { FrontChip } from './components'
import { DateBlock } from './DateBlock'
import { groupByWeek } from './rotation'
import { ScheduleFormModal } from './ScheduleFormModal'

export function SchedulesPage() {
  const navigate = useNavigate()
  const [month, setMonth] = useState(currentMonth)
  const [formOpen, setFormOpen] = useState(false)
  const schedules = useSchedules(monthRange(month))
  const sources = useRosterSources()
  const createSchedule = useCreateSchedule()
  const today = todayISO()

  const fronts = sources.data?.fronts ?? []
  const weeks = groupByWeek(schedules.data ?? [])

  return (
    <>
      <PageHeader
        title="Escalas"
        description="Eventos do mês por semana. Clique em um evento para editar dados e equipe."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="size-4" />
            Novo evento
          </Button>
        }
      />

      <div className="mb-5 sm:w-fit">
        <MonthNavigator value={month} onChange={setMonth} />
      </div>

      <ErrorAlert error={schedules.error ?? sources.error} className="mb-4" />

      {schedules.isPending ? (
        <PageLoader />
      ) : weeks.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nenhum evento neste mês"
          description="Adicione um evento para montar a escala."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="size-4" />
              Novo evento
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {weeks.map((week) => {
            const band = fronts.find((f) => f.rotation_order === week.rotationOrder)
            return (
              <section key={week.monday}>
                <header className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
                  <h2 className="text-sm font-semibold text-fg">
                    Semana {formatDayMonth(week.monday)} – {formatDayMonth(week.sunday)}
                  </h2>
                  {band && (
                    <span className="flex items-center gap-2 text-xs text-fg-muted">
                      Banda da semana: <FrontChip name={band.name} color={band.color} />
                    </span>
                  )}
                </header>

                <Card className="divide-y divide-line overflow-hidden">
                  {week.items.map((schedule) => {
                    return (
                      <Link
                        key={schedule.id}
                        to={`/admin/escalas/${schedule.id}`}
                        className={cn(
                          'flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted',
                          schedule.event_date < today && 'opacity-60',
                        )}
                      >
                        <DateBlock
                          date={schedule.event_date}
                          highlight={schedule.event_date === today}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-fg">{schedule.title}</p>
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
                        <div className="hidden flex-wrap items-center justify-end gap-1.5 sm:flex">
                          {schedule.front && (
                            <FrontChip name={schedule.front.name} color={schedule.front.color} />
                          )}
                          {schedule.status === 'draft' && <Badge tone="warning">Rascunho</Badge>}
                        </div>
                        <ChevronRight className="size-4 shrink-0 text-fg-subtle" />
                      </Link>
                    )
                  })}
                </Card>
              </section>
            )
          })}
        </div>
      )}

      <ScheduleFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        schedule={null}
        fronts={fronts}
        saving={createSchedule.isPending}
        error={createSchedule.error}
        onSubmit={async (values) => {
          const created = await createSchedule.mutateAsync({ ...values, status: 'published' })
          setFormOpen(false)
          navigate(`/admin/escalas/${created.id}`)
        }}
      />
    </>
  )
}

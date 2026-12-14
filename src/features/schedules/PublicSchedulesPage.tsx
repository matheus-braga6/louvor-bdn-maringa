import { Clock, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { MonthNavigator } from '@/components/MonthNavigator'
import { Card } from '@/components/ui/Card'
import { ErrorAlert } from '@/components/ui/feedback'
import { Input } from '@/components/ui/form'
import { PageLoader } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'
import {
  addDays,
  currentMonth,
  shiftMonth,
  formatDateLong,
  formatMonth,
  formatTime,
  formatTimeRange,
  mondayOf,
  monthRange,
  parseISODate,
  todayISO,
  type MonthRef,
} from '@/lib/dates'
import { matchesSearch } from '@/lib/text'
import { usePublishedSchedules, useRosterSources, type RosterSources } from './api'
import { FrontChip, RosterList } from './components'
import { DateBlock } from './DateBlock'
import { FrontFilter } from './FrontFilter'
import { buildRoster, type RosterRole } from './roster'
import { weekRotationOrder } from './rotation'

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

const FILTER_KEY = 'escalas-filtro-equipes'

function loadFrontFilter(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(FILTER_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

type CalendarEvent = {
  id: string
  event_date: string
  event_time: string | null
  end_time: string | null
  arrival_time: string | null
  title: string
  notes: string | null
  front: RosterSources['fronts'][number] | undefined
  roles: RosterRole[]
}

export function PublicSchedulesPage() {
  const [month, setMonth] = useState(currentMonth)
  const [selected, setSelected] = useState<string | null>(null)
  const [slide, setSlide] = useState<1 | -1 | 0>(0)
  const [person, setPerson] = useState('')
  const [frontFilter, setFrontFilter] = useState<string[]>(loadFrontFilter)
  const range = monthRange(month)
  const schedules = usePublishedSchedules(range)
  const sources = useRosterSources()
  const today = todayISO()
  const searching = person.trim() !== ''

  // O filtro de equipes fica salvo no aparelho
  useEffect(() => {
    localStorage.setItem(FILTER_KEY, JSON.stringify(frontFilter))
  }, [frontFilter])

  const fronts = useMemo(() => sources.data?.fronts ?? [], [sources.data])
  // Ignora equipes salvas que não existem mais
  const activeFilter = frontFilter.filter((id) => fronts.some((f) => f.id === id))

  // Eventos do mês com a equipe já montada
  const events = useMemo<CalendarEvent[]>(() => {
    const data = sources.data
    if (!schedules.data || !data) return []
    return schedules.data.map((s) => ({
      ...s,
      front: data.fronts.find((f) => f.id === s.front_id),
      roles: buildRoster(s, data),
    }))
  }, [schedules.data, sources.data])

  // Eventos das equipes escolhidas no filtro (sem filtro: todas)
  const filtered = activeFilter.length
    ? events.filter((e) => e.front && activeFilter.includes(e.front.id))
    : events

  const byDate = new Map<string, CalendarEvent[]>()
  for (const event of filtered) {
    byDate.set(event.event_date, [...(byDate.get(event.event_date) ?? []), event])
  }

  const isMatch = (event: CalendarEvent) =>
    event.roles.some((r) => r.people.some((p) => matchesSearch(p.searchText, person)))
  const highlight = searching
    ? (p: { searchText: string }) => matchesSearch(p.searchText, person)
    : undefined

  // Dias do calendário: semanas completas de segunda a domingo
  const days: string[] = []
  for (let d = mondayOf(range.from); d <= addDays(mondayOf(range.to), 6); d = addDays(d, 1)) {
    days.push(d)
  }
  const inMonth = (date: string) => date >= range.from && date <= range.to
  const selectedDate = selected ?? (inMonth(today) ? today : (events[0]?.event_date ?? range.from))

  function changeMonth(value: MonthRef) {
    // Direção da animação: +1 = mês seguinte (entra pela direita), -1 = anterior
    const forward = value.year * 12 + value.month > month.year * 12 + month.month
    setSlide(forward ? 1 : -1)
    setMonth(value)
    setSelected(null)
  }

  // Deslizar o dedo no calendário (celular): esquerda = próximo mês, direita = anterior
  const touchStart = useRef<{ x: number; y: number; time: number } | null>(null)

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0]
    touchStart.current =
      event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, time: Date.now() } : null
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    // Só gesto claramente horizontal, com distância mínima e rápido (não atrapalha rolar a página)
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - start.time > 700) {
      return
    }
    changeMonth(shiftMonth(month, dx < 0 ? 1 : -1))
  }

  function selectDay(date: string) {
    setSelected(date)
    setPerson('')
  }

  const weekBand = fronts.find((f) => f.rotation_order === weekRotationOrder(selectedDate))
  const loading = schedules.isPending || sources.isPending

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Escalas do louvor</h1>
        <p className="mt-1 text-sm text-fg-muted">Toque em um dia para ver quem está escalado.</p>
      </div>

      {/* Uma linha só quando cabe (pelo espaço da barra, não da tela); senão empilha em largura total */}
      <div className="@container mb-4">
        <div className="flex flex-col gap-3 @min-[46rem]:flex-row @min-[46rem]:items-center @min-[46rem]:justify-between">
          <div>
            <MonthNavigator value={month} onChange={changeMonth} />
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 @min-[46rem]:w-64 @min-[46rem]:flex-none">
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
            <FrontFilter fronts={fronts} selected={activeFilter} onChange={setFrontFilter} />
          </div>
        </div>
      </div>

      {/* Equipes filtradas (clique para tirar) */}
      {activeFilter.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {activeFilter.map((id) => {
            const front = fronts.find((f) => f.id === id)
            if (!front) return null
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFrontFilter(activeFilter.filter((f) => f !== id))}
                className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-fg-soft ring-1 ring-line ring-inset hover:text-fg"
                aria-label={`Tirar ${front.name} do filtro`}
              >
                <span className="size-2 rounded-full" style={{ backgroundColor: front.color }} />
                {front.name}
                <X className="size-3" />
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setFrontFilter([])}
            className="text-xs font-medium text-accent hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      )}

      <ErrorAlert error={schedules.error ?? sources.error} className="mb-4" />

      {loading ? (
        <PageLoader spinnerOnly />
      ) : (
        <>
          {/* Calendário */}
          {/* z-10: a prévia dos dias precisa ficar por cima dos cards de detalhe */}
          <Card
            className="relative z-10 touch-pan-y overflow-x-clip p-2 sm:p-4"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div
              key={`${month.year}-${month.month}`}
              className={cn(
                'grid grid-cols-7 gap-1 sm:gap-1.5',
                slide === 1 && 'motion-safe:animate-month-next',
                slide === -1 && 'motion-safe:animate-month-prev',
              )}
            >
              {WEEKDAYS.map((weekday) => (
                <div
                  key={weekday}
                  className="pb-1 text-center text-[11px] font-semibold tracking-wide text-fg-subtle uppercase"
                >
                  {weekday}
                </div>
              ))}

              {days.map((date, index) => {
                const list = byDate.get(date) ?? []
                const outside = !inMonth(date)
                const isSelected = !searching && date === selectedDate
                const hasMatch = searching && list.some(isMatch)
                const column = index % 7
                return (
                  <div key={date} className="group relative">
                    <button
                      type="button"
                      disabled={outside}
                      onClick={() => selectDay(date)}
                      aria-pressed={isSelected}
                      aria-label={`${formatDateLong(date)}: ${list.length} escala(s)`}
                      className={cn(
                        // celular: número centralizado; computador: no canto, como calendário de mesa
                        'flex h-[4.25rem] w-full flex-col items-center rounded-xl px-1.5 py-2 transition-colors sm:h-20 sm:items-start sm:p-2',
                        outside ? 'cursor-default opacity-25' : 'hover:bg-muted',
                        isSelected && 'bg-accent-soft ring-2 ring-brand-500 ring-inset',
                        hasMatch && 'bg-highlight/10 ring-2 ring-highlight ring-inset',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center rounded-full text-xs font-semibold sm:text-sm',
                          date === today ? 'bg-brand-600 text-white' : 'text-fg',
                        )}
                      >
                        {parseISODate(date).getDate()}
                      </span>
                      <span className="mt-auto flex w-full flex-col gap-[3px]">
                        {list.slice(0, 4).map((event) => (
                          <span
                            key={event.id}
                            className={cn(
                              'h-[3px] w-full rounded-full sm:h-1',
                              searching && !isMatch(event) && 'opacity-20',
                            )}
                            style={{ backgroundColor: event.front?.color ?? 'var(--fg-subtle)' }}
                          />
                        ))}
                      </span>
                    </button>

                    {/* Prévia ao passar o mouse (desktop) */}
                    {list.length > 0 && !outside && (
                      <div
                        role="tooltip"
                        className={cn(
                          'pointer-events-none absolute top-full z-20 mt-1 hidden w-64 rounded-xl border border-line bg-surface p-3 shadow-xl shadow-black/30 lg:group-hover:block',
                          column <= 1
                            ? 'left-0'
                            : column >= 5
                              ? 'right-0'
                              : 'left-1/2 -translate-x-1/2',
                        )}
                      >
                        <p className="mb-2 text-xs font-semibold text-fg first-letter:uppercase">
                          {formatDateLong(date)}
                        </p>
                        <ul className="space-y-1.5">
                          {list.map((event) => (
                            <li key={event.id} className="flex items-start gap-2 text-xs">
                              <span
                                className="mt-1 size-2 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: event.front?.color ?? 'var(--fg-subtle)',
                                }}
                              />
                              <span className="w-10 shrink-0 text-fg-muted tabular-nums">
                                {formatTime(event.event_time)}
                              </span>
                              <span className="text-fg">
                                {event.title}
                                {event.front && (
                                  <span className="block text-fg-muted">{event.front.name}</span>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Detalhes */}
          <section className="mt-6">
            {searching ? (
              <>
                <h2 className="mb-3 px-1 text-sm font-semibold text-fg">
                  Escalas com “{person.trim()}” em {formatMonth(month)}
                </h2>
                {filtered.filter(isMatch).length === 0 ? (
                  <p className="px-1 text-sm text-fg-muted">
                    Nenhuma escala com esse nome neste mês.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filtered.filter(isMatch).map((event) => (
                      <EventCard key={event.id} event={event} showDate highlight={highlight} />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
                  <h2 className="text-sm font-semibold text-fg first-letter:uppercase">
                    {formatDateLong(selectedDate)}
                  </h2>
                  {weekBand && (
                    <span className="flex items-center gap-2 text-xs text-fg-muted">
                      Banda da semana: <FrontChip name={weekBand.name} color={weekBand.color} />
                    </span>
                  )}
                </div>
                {(byDate.get(selectedDate) ?? []).length === 0 ? (
                  <p className="px-1 text-sm text-fg-muted">
                    {events.length === 0
                      ? 'As escalas deste mês ainda não foram publicadas.'
                      : activeFilter.length > 0
                        ? 'Nenhuma escala das equipes filtradas neste dia.'
                        : 'Nenhuma escala neste dia.'}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {(byDate.get(selectedDate) ?? []).map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
    </>
  )
}

function EventCard({
  event,
  showDate = false,
  highlight,
}: {
  event: CalendarEvent
  showDate?: boolean
  highlight?: (person: { searchText: string }) => boolean
}) {
  const today = todayISO()
  return (
    <Card className={cn('p-5', event.event_date < today && 'opacity-70')}>
      <div className="flex items-start gap-4">
        {showDate && <DateBlock date={event.event_date} highlight={event.event_date === today} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-fg">{event.title}</h3>
            {event.front && <FrontChip name={event.front.name} color={event.front.color} />}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
            {event.event_time && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" />
                {formatTimeRange(event.event_time, event.end_time)}
              </span>
            )}
            {event.arrival_time && <span>· chegada {formatTime(event.arrival_time)}</span>}
          </p>
          {event.notes && (
            <p className="mt-2 text-sm whitespace-pre-line text-fg-soft">{event.notes}</p>
          )}
        </div>
      </div>
      <div className="mt-4 border-t border-line pt-4">
        <RosterList roles={event.roles} highlight={highlight} />
      </div>
    </Card>
  )
}

import { Check, Pencil, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorAlert } from '@/components/ui/feedback'
import { PageLoader } from '@/components/ui/Spinner'
import { useAuth } from '@/features/auth/auth-context'
import { useFronts } from '@/features/ministry/api'
import { cn } from '@/lib/cn'
import {
  addDays,
  formatDateLong,
  formatDayMonth,
  formatTimeRange,
  formatWeekdayShort,
  todayISO,
} from '@/lib/dates'
import {
  defaultEntries,
  useSaveWeek,
  useStudioSettings,
  useStudioWeek,
  type StudioEntry,
} from './api'
import { BookingFormModal, type BookingDraft } from './BookingFormModal'
import { activeWeekStart, DEFAULT_RESET, nextReset } from './week'

const PERIODS = [
  { key: 'manha', label: 'Manhã', hint: 'até 12h', start: '09:00', from: '00:00', to: '12:00' },
  { key: 'tarde', label: 'Tarde', hint: '12h às 18h', start: '14:00', from: '12:00', to: '18:00' },
  {
    key: 'noite',
    label: 'Noite',
    hint: 'a partir das 18h',
    start: '19:00',
    from: '18:00',
    to: '24:00',
  },
]

/** "Banda 01 (Vermelha)" → "Banda 01" (cabe melhor na grade) */
const shortName = (name: string) => name.replace(/\s*\(.*\)\s*$/, '')

export function StudioPage() {
  const { isAdmin } = useAuth()
  const today = todayISO()
  const settings = useStudioSettings()
  const reset = settings.data ?? DEFAULT_RESET

  // Semana exibida: muda no momento do reset configurado (padrão: domingo 23h59m59s).
  // A semana nova começa sem alterações, ou seja, volta aos horários fixos.
  const [now, setNow] = useState(() => new Date())
  const weekStart = activeWeekStart(now, reset)

  // Se a página ficar aberta no momento do reset, troca sozinha para a semana nova
  useEffect(() => {
    const wait = nextReset(new Date(), reset).getTime() - Date.now() + 500
    const timer = setTimeout(() => setNow(new Date()), Math.min(wait, 2_147_483_647))
    return () => clearTimeout(timer)
  }, [reset, now])

  const week = useStudioWeek(weekStart)
  const fronts = useFronts()
  const saveWeek = useSaveWeek()
  const [draft, setDraft] = useState<BookingDraft | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // Modo de edição: as mudanças ficam só na tela até clicar em "Salvar"
  const [editEntries, setEditEntries] = useState<StudioEntry[] | null>(null)
  const [dirty, setDirty] = useState(false)
  const editing = isAdmin && editEntries !== null

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const entries = editEntries ?? week.data?.entries ?? []

  function openDraft(value: BookingDraft) {
    setDraft(value)
    setModalOpen(true)
  }

  function entriesFor(date: string, from = '00:00', to = '24:00') {
    return entries
      .filter((e) => e.date === date && e.start_time >= from && e.start_time < to)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
  }

  function startEditing() {
    saveWeek.reset()
    setEditEntries([...(week.data?.entries ?? [])])
    setDirty(false)
  }

  function cancelEditing() {
    if (dirty && !window.confirm('Descartar as alterações que não foram salvas?')) return
    setEditEntries(null)
    setDirty(false)
  }

  function restoreDefaults() {
    setEditEntries(defaultEntries(weekStart, week.data?.defaults ?? []))
    setDirty(true)
  }

  function applyEntry(entry: StudioEntry) {
    setEditEntries((list) => {
      const current = list ?? []
      return current.some((e) => e.key === entry.key)
        ? current.map((e) => (e.key === entry.key ? entry : e))
        : [...current, entry]
    })
    setDirty(true)
  }

  function removeEntry(key: string) {
    setEditEntries((list) => (list ?? []).filter((e) => e.key !== key))
    setDirty(true)
  }

  async function save() {
    if (!editEntries) return
    try {
      await saveWeek.mutateAsync({ weekStart, entries: editEntries })
      setEditEntries(null)
      setDirty(false)
    } catch {
      // exibido via saveWeek.error
    }
  }

  return (
    <>
      <PageHeader title="Estúdio" description="Agenda de uso do estúdio nesta semana." />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold text-fg">
          Semana de {formatDayMonth(weekStart)} a {formatDayMonth(addDays(weekStart, 6))}
        </span>
        {isAdmin &&
          week.data &&
          (editing ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={restoreDefaults} disabled={saveWeek.isPending}>
                <RotateCcw className="size-4" />
                Restaurar padrão
              </Button>
              <Button variant="secondary" onClick={cancelEditing} disabled={saveWeek.isPending}>
                Cancelar
              </Button>
              <Button onClick={save} loading={saveWeek.isPending}>
                <Check className="size-4" />
                Salvar
              </Button>
            </div>
          ) : (
            <Button onClick={startEditing}>
              <Pencil className="size-4" />
              Editar semana
            </Button>
          ))}
      </div>

      {editing && (
        <p className="mb-3 rounded-xl bg-accent-soft px-4 py-2.5 text-sm text-accent">
          Modo de edição: clique em um horário para alterar ou remover, ou no + para adicionar. Nada
          é gravado até você clicar em <strong>Salvar</strong>.
        </p>
      )}

      <ErrorAlert error={week.error ?? saveWeek.error} className="mb-4" />

      {week.isPending ? (
        <PageLoader />
      ) : (
        <>
          {/* Computador: 7 colunas (dias) × 3 linhas (períodos) */}
          <Card className="hidden overflow-hidden md:block">
            <div className="grid grid-cols-[96px_repeat(7,minmax(0,1fr))]">
              <div />
              {days.map((date) => (
                <div
                  key={date}
                  className={cn(
                    'border-l border-line px-2 py-2.5 text-center',
                    date === today && 'bg-accent-soft',
                  )}
                >
                  <p
                    className={cn(
                      'text-[11px] font-semibold tracking-wide uppercase',
                      date === today ? 'text-accent' : 'text-fg-subtle',
                    )}
                  >
                    {formatWeekdayShort(date)}
                  </p>
                  <p className="text-sm font-semibold text-fg">{formatDayMonth(date)}</p>
                </div>
              ))}

              {PERIODS.map((period) => (
                <PeriodRow
                  key={period.key}
                  period={period}
                  days={days}
                  today={today}
                  editing={editing}
                  entriesFor={entriesFor}
                  onEdit={(entry) => openDraft({ entry, date: entry.date, start: period.start })}
                  onAdd={(date) => openDraft({ entry: null, date, start: period.start })}
                />
              ))}
            </div>
          </Card>

          {/* Celular: um bloco por dia */}
          <div className="space-y-3 md:hidden">
            {days.map((date) => {
              const list = entriesFor(date)
              return (
                <Card key={date} className={cn('p-4', date === today && 'ring-2 ring-brand-500')}>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold text-fg first-letter:uppercase">
                      {formatDateLong(date)}
                    </p>
                    {editing && (
                      <button
                        type="button"
                        onClick={() => openDraft({ entry: null, date, start: '19:00' })}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-accent hover:bg-accent-soft"
                      >
                        <Plus className="size-3.5" />
                        Adicionar
                      </button>
                    )}
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-fg-subtle">Livre</p>
                  ) : (
                    <div className="space-y-1.5">
                      {list.map((entry) => (
                        <EntryChip
                          key={entry.key}
                          entry={entry}
                          onClick={
                            editing
                              ? () => openDraft({ entry, date: entry.date, start: '19:00' })
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </>
      )}

      {isAdmin && (
        <BookingFormModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          weekStart={weekStart}
          draft={draft}
          fronts={fronts.data ?? []}
          onSave={applyEntry}
          onRemove={removeEntry}
        />
      )}
    </>
  )
}

type Period = (typeof PERIODS)[number]

function PeriodRow({
  period,
  days,
  today,
  editing,
  entriesFor,
  onEdit,
  onAdd,
}: {
  period: Period
  days: string[]
  today: string
  editing: boolean
  entriesFor: (date: string, from: string, to: string) => StudioEntry[]
  onEdit: (entry: StudioEntry) => void
  onAdd: (date: string) => void
}) {
  return (
    <>
      <div className="border-t border-line px-3 py-3">
        <p className="text-sm font-semibold text-fg">{period.label}</p>
        <p className="text-[11px] text-fg-subtle">{period.hint}</p>
      </div>
      {days.map((date) => (
        <div
          key={date}
          className={cn(
            'flex min-h-28 flex-col gap-1.5 border-t border-l border-line p-1.5',
            date === today && 'bg-accent-soft/40',
          )}
        >
          {entriesFor(date, period.from, period.to).map((entry) => (
            <EntryChip
              key={entry.key}
              entry={entry}
              onClick={editing ? () => onEdit(entry) : undefined}
            />
          ))}
          {editing && (
            <button
              type="button"
              onClick={() => onAdd(date)}
              className="mt-auto flex items-center justify-center rounded-lg py-1 text-fg-subtle hover:bg-muted hover:text-fg"
              aria-label={`Adicionar horário: ${period.label}, ${formatDateLong(date)}`}
            >
              <Plus className="size-4" />
            </button>
          )}
        </div>
      ))}
    </>
  )
}

function EntryChip({ entry, onClick }: { entry: StudioEntry; onClick?: () => void }) {
  const color = entry.front?.color ?? 'var(--fg-subtle)'
  const name = entry.front ? shortName(entry.front.name) : entry.title
  const content = (
    <>
      <span className="block truncate font-semibold text-fg">{name}</span>
      <span className="block text-fg-muted">
        {formatTimeRange(entry.start_time, entry.end_time)}
      </span>
      {entry.front && entry.title !== 'Ensaio' && (
        <span className="block truncate text-fg-muted">{entry.title}</span>
      )}
      {entry.notes && <span className="block truncate text-fg-subtle">{entry.notes}</span>}
    </>
  )
  const className =
    'block w-full rounded-lg border-l-[3px] bg-muted/70 px-2 py-1.5 text-left text-xs leading-snug'
  const title = [entry.front?.name ?? entry.title, entry.notes].filter(Boolean).join(' · ')

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(className, 'transition-colors hover:bg-muted')}
      style={{ borderLeftColor: color }}
    >
      {content}
    </button>
  ) : (
    <div className={className} style={{ borderLeftColor: color }} title={title}>
      {content}
    </div>
  )
}

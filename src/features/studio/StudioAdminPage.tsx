import { ExternalLink, Plus, RotateCcw } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorAlert } from '@/components/ui/feedback'
import { Field, Input, Select } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/Spinner'
import { useFronts } from '@/features/ministry/api'
import { formatTimeRange } from '@/lib/dates'
import {
  useDeleteStudioDefault,
  useSaveStudioDefault,
  useStudioDefaults,
  useStudioSettings,
  useUpdateStudioSettings,
  type StudioDefaultRow,
} from './api'
import { DEFAULT_RESET, describeReset, WEEKDAYS } from './week'

export function StudioAdminPage() {
  const defaults = useStudioDefaults()
  const settings = useStudioSettings()
  const fronts = useFronts()
  const [modal, setModal] = useState<{ open: boolean; row: StudioDefaultRow | null }>({
    open: false,
    row: null,
  })

  return (
    <>
      <PageHeader
        title="Estúdio"
        description="Horários fixos de ensaio e o momento em que a agenda volta ao padrão."
        actions={
          <Link
            to="/estudio"
            className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-fg-muted hover:bg-muted hover:text-fg"
          >
            <ExternalLink className="size-4" />
            Ver agenda
          </Link>
        }
      />

      <ErrorAlert error={defaults.error ?? settings.error ?? fronts.error} className="mb-4" />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Horários fixos */}
        <Card className="overflow-hidden lg:col-span-2">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 className="font-semibold text-fg">Horários fixos</h2>
              <p className="mt-0.5 text-sm text-fg-muted">
                Reservados toda semana. Semanas já editadas e salvas só mudam no próximo reset.
              </p>
            </div>
            <Button onClick={() => setModal({ open: true, row: null })}>
              <Plus className="size-4" />
              Novo horário fixo
            </Button>
          </header>

          {defaults.isPending ? (
            <PageLoader />
          ) : defaults.data?.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-fg-muted">
              Nenhum horário fixo cadastrado.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {defaults.data?.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, row })}
                    className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-muted"
                  >
                    <span className="w-20 shrink-0 text-sm font-semibold text-fg">
                      {WEEKDAYS[row.weekday - 1]}
                    </span>
                    <span className="w-24 shrink-0 text-sm text-fg-soft tabular-nums">
                      {formatTimeRange(row.start_time, row.end_time)}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-fg">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: row.front?.color ?? 'var(--fg-subtle)' }}
                      />
                      <span className="truncate">{row.front?.name ?? '—'}</span>
                    </span>
                    <span className="hidden text-sm text-fg-muted sm:block">{row.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Reset */}
        <ResetCard
          key={
            settings.data
              ? `${settings.data.reset_weekday}-${settings.data.reset_time}`
              : 'carregando'
          }
          current={settings.data ?? DEFAULT_RESET}
          loading={settings.isPending}
        />
      </div>

      <DefaultFormModal
        open={modal.open}
        row={modal.row}
        fronts={fronts.data ?? []}
        onClose={() => setModal((s) => ({ ...s, open: false }))}
      />
    </>
  )
}

// ---------------------------------------------------------------------------
// Reset da agenda
// ---------------------------------------------------------------------------

function ResetCard({
  current,
  loading,
}: {
  current: { reset_weekday: number; reset_time: string }
  loading: boolean
}) {
  const update = useUpdateStudioSettings()
  const [weekday, setWeekday] = useState(current.reset_weekday)
  const [time, setTime] = useState(current.reset_time.slice(0, 8))
  const changed = weekday !== current.reset_weekday || time !== current.reset_time.slice(0, 8)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // input time com segundos devolve 'HH:MM:SS'; sem segundos, 'HH:MM'
    const value = time.length === 5 ? `${time}:00` : time
    update.mutate({ reset_weekday: weekday, reset_time: value })
  }

  return (
    <Card className="h-fit">
      <header className="border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold text-fg">
          <RotateCcw className="size-4 text-accent" />
          Reset da agenda
        </h2>
        <p className="mt-0.5 text-sm text-fg-muted">
          Momento em que a agenda volta aos horários fixos e passa a mostrar a próxima semana.
        </p>
      </header>
      <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
        <Field label="Dia" htmlFor="reset_weekday">
          <Select
            id="reset_weekday"
            value={weekday}
            disabled={loading}
            onChange={(e) => setWeekday(Number(e.target.value))}
          >
            {WEEKDAYS.map((label, index) => (
              <option key={label} value={index + 1}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Horário" htmlFor="reset_time">
          <Input
            id="reset_time"
            type="time"
            step={1}
            required
            value={time}
            disabled={loading}
            onChange={(e) => setTime(e.target.value)}
          />
        </Field>
        <p className="text-xs text-fg-muted">
          Atual: <span className="font-medium text-fg-soft">{describeReset(current)}</span>
        </p>
        <ErrorAlert error={update.error} />
        <Button type="submit" className="w-full" disabled={!changed} loading={update.isPending}>
          Salvar reset
        </Button>
      </form>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Horário fixo (novo / editar)
// ---------------------------------------------------------------------------

function DefaultFormModal({
  open,
  row,
  fronts,
  onClose,
}: {
  open: boolean
  row: StudioDefaultRow | null
  fronts: { id: string; name: string }[]
  onClose: () => void
}) {
  const save = useSaveStudioDefault()
  const remove = useDeleteStudioDefault()

  async function handleDelete() {
    if (!row || !window.confirm('Remover este horário fixo?')) return
    await remove.mutateAsync(row.id)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={row ? 'Editar horário fixo' : 'Novo horário fixo'}
      description="Reservado toda semana na agenda do estúdio."
      footer={
        <>
          {row && (
            <Button
              variant="ghost"
              className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
              onClick={handleDelete}
              loading={remove.isPending}
            >
              Remover
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="studio-default-form" loading={save.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <DefaultForm
        row={row}
        fronts={fronts}
        error={save.error ?? remove.error}
        onSubmit={async (values) => {
          await save.mutateAsync({ id: row?.id, values })
          onClose()
        }}
      />
    </Modal>
  )
}

type DefaultValues = {
  weekday: number
  start_time: string
  end_time: string
  title: string
  front_id: string | null
}

function DefaultForm({
  row,
  fronts,
  error,
  onSubmit,
}: {
  row: StudioDefaultRow | null
  fronts: { id: string; name: string }[]
  error: unknown
  onSubmit: (values: DefaultValues) => Promise<void>
}) {
  const [weekday, setWeekday] = useState(row?.weekday ?? 1)
  const [start, setStart] = useState(row?.start_time.slice(0, 5) ?? '18:30')
  const [end, setEnd] = useState(row?.end_time.slice(0, 5) ?? '20:00')
  const [frontId, setFrontId] = useState(row?.front_id ?? '')
  const [title, setTitle] = useState(row?.title ?? 'Ensaio')
  const [localError, setLocalError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (end <= start) {
      setLocalError('O fim precisa ser depois do início.')
      return
    }
    setLocalError('')
    try {
      await onSubmit({
        weekday,
        start_time: start,
        end_time: end,
        title: title.trim() || 'Ensaio',
        front_id: frontId || null,
      })
    } catch {
      // exibido via `error`
    }
  }

  return (
    <form id="studio-default-form" onSubmit={handleSubmit} className="space-y-4">
      <Field label="Banda / frente" htmlFor="default_front">
        <Select id="default_front" value={frontId} onChange={(e) => setFrontId(e.target.value)}>
          <option value="">— Nenhuma —</option>
          {fronts.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="O que é" htmlFor="default_title" required>
        <Input
          id="default_title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field label="Dia da semana" htmlFor="default_weekday" required>
        <Select
          id="default_weekday"
          value={weekday}
          onChange={(e) => setWeekday(Number(e.target.value))}
        >
          {WEEKDAYS.map((label, index) => (
            <option key={label} value={index + 1}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Início" htmlFor="default_start" required>
          <Input
            id="default_start"
            type="time"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </Field>
        <Field label="Fim" htmlFor="default_end" required>
          <Input
            id="default_end"
            type="time"
            required
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </Field>
      </div>
      {localError && <p className="text-sm text-danger">{localError}</p>}
      <ErrorAlert error={error} />
    </form>
  )
}

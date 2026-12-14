import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { addDays, formatDateLong } from '@/lib/dates'
import type { StudioEntry } from './api'

const TITLE_SUGGESTIONS = ['Ensaio', 'Gravação', 'Reunião', 'Aula']

export type BookingDraft = {
  /** horário existente (editar) ou null (novo) */
  entry: StudioEntry | null
  date: string
  start: string
}

type FrontOption = { id: string; name: string; color: string }

type BookingFormModalProps = {
  open: boolean
  onClose: () => void
  weekStart: string
  draft: BookingDraft | null
  fronts: FrontOption[]
  /** altera a semana na tela; só vai para o banco no "Salvar" da página */
  onSave: (entry: StudioEntry) => void
  onRemove: (key: string) => void
}

export function BookingFormModal({
  open,
  onClose,
  weekStart,
  draft,
  fronts,
  onSave,
  onRemove,
}: BookingFormModalProps) {
  const existing = draft?.entry ?? null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? 'Editar horário' : 'Novo horário'}
      footer={
        <>
          {existing && (
            <Button
              variant="ghost"
              className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
              onClick={() => {
                onRemove(existing.key)
                onClose()
              }}
            >
              Remover
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="booking-form">
            Aplicar
          </Button>
        </>
      }
    >
      {draft && (
        <BookingForm
          draft={draft}
          weekStart={weekStart}
          fronts={fronts}
          onSubmit={(entry) => {
            onSave(entry)
            onClose()
          }}
        />
      )}
    </Modal>
  )
}

/** '18:30' + 2h → '20:30' (fim sugerido para um novo horário) */
function plusHours(time: string, hours: number) {
  const [h, m] = time.split(':').map(Number)
  return `${String(Math.min(23, h + hours)).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function BookingForm({
  draft,
  weekStart,
  fronts,
  onSubmit,
}: {
  draft: BookingDraft
  weekStart: string
  fronts: FrontOption[]
  onSubmit: (entry: StudioEntry) => void
}) {
  const entry = draft.entry
  const [frontId, setFrontId] = useState(entry?.front?.id ?? '')
  const [title, setTitle] = useState(entry?.title ?? 'Ensaio')
  const [date, setDate] = useState(entry?.date ?? draft.date)
  const [start, setStart] = useState(entry?.start_time.slice(0, 5) ?? draft.start)
  const [end, setEnd] = useState(entry?.end_time.slice(0, 5) ?? plusHours(draft.start, 2))
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const [error, setError] = useState('')
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (end <= start) {
      setError('O fim precisa ser depois do início.')
      return
    }
    const front = fronts.find((f) => f.id === frontId)
    onSubmit({
      key: entry?.key ?? `novo-${crypto.randomUUID()}`,
      bookingId: entry?.bookingId ?? null,
      date,
      start_time: `${start}:00`,
      end_time: `${end}:00`,
      title: title.trim() || 'Ensaio',
      notes: notes.trim() || null,
      front: front ? { id: front.id, name: front.name, color: front.color } : null,
    })
  }

  return (
    <form id="booking-form" onSubmit={handleSubmit} className="space-y-4">
      <Field label="Banda / frente" htmlFor="booking_front">
        <Select id="booking_front" value={frontId} onChange={(e) => setFrontId(e.target.value)}>
          <option value="">— Nenhuma —</option>
          {fronts.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="O que é" htmlFor="booking_title" required>
        <Input
          id="booking_title"
          required
          list="booking-title-suggestions"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <datalist id="booking-title-suggestions">
          {TITLE_SUGGESTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>
      <Field label="Dia" htmlFor="booking_date" required>
        <Select id="booking_date" value={date} onChange={(e) => setDate(e.target.value)}>
          {days.map((d) => (
            <option key={d} value={d}>
              {formatDateLong(d)}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Início" htmlFor="booking_start" required>
          <Input
            id="booking_start"
            type="time"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </Field>
        <Field label="Fim" htmlFor="booking_end" required>
          <Input
            id="booking_end"
            type="time"
            required
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </Field>
      </div>
      <Field label="Observações" htmlFor="booking_notes">
        <Textarea
          id="booking_notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
      {error && <p className="text-sm text-danger">{error}</p>}
    </form>
  )
}

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorAlert } from '@/components/ui/feedback'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { oneHourBefore, todayISO } from '@/lib/dates'
import type { Schedule } from '@/types'

export type ScheduleFormValues = {
  event_date: string
  event_time: string | null
  end_time: string | null
  arrival_time: string | null
  title: string
  front_id: string | null
  notes: string | null
}

const TITLE_SUGGESTIONS = [
  'Culto Domingo Manhã',
  'Culto Domingo Noite',
  'Culto Teens',
  'Culto Avalanche',
  'Culto de Sábado',
  'Culto de Homens',
  'Culto dos Homens',
  'Culto de Casais',
  'Culto de Mulheres',
  'Recrie',
  'Culto Kids',
  'Ministério Infantil',
  'Oração dos Homens',
  'Paranavaí',
  'Capelania',
  'Ensaio',
]

type ScheduleFormModalProps = {
  open: boolean
  onClose: () => void
  schedule: Schedule | null
  fronts: { id: string; name: string }[]
  saving: boolean
  error: unknown
  onSubmit: (values: ScheduleFormValues) => Promise<void>
}

export function ScheduleFormModal({
  open,
  onClose,
  schedule,
  fronts,
  saving,
  error,
  onSubmit,
}: ScheduleFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={schedule ? 'Editar evento' : 'Novo evento'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="schedule-form" loading={saving}>
            Salvar
          </Button>
        </>
      }
    >
      <ScheduleForm schedule={schedule} fronts={fronts} error={error} onSubmit={onSubmit} />
    </Modal>
  )
}

const hhmm = (value: string | null | undefined) => value?.slice(0, 5) ?? ''

function ScheduleForm({
  schedule,
  fronts,
  error,
  onSubmit,
}: {
  schedule: Schedule | null
  fronts: { id: string; name: string }[]
  error: unknown
  onSubmit: (values: ScheduleFormValues) => Promise<void>
}) {
  const initialStart = hhmm(schedule?.event_time) || '19:30'
  const [title, setTitle] = useState(schedule?.title ?? '')
  const [date, setDate] = useState(schedule?.event_date ?? todayISO())
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(hhmm(schedule?.end_time))
  const [arrival, setArrival] = useState(
    schedule ? hhmm(schedule.arrival_time) : oneHourBefore(initialStart),
  )
  // A chegada acompanha o início (1h antes) até ser editada à mão
  const [arrivalTouched, setArrivalTouched] = useState(
    !!schedule && hhmm(schedule.arrival_time) !== oneHourBefore(initialStart),
  )
  const [frontId, setFrontId] = useState(schedule?.front_id ?? '')
  const [notes, setNotes] = useState(schedule?.notes ?? '')

  function changeStart(value: string) {
    setStart(value)
    if (!arrivalTouched && value) setArrival(oneHourBefore(value))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await onSubmit({
        event_date: date,
        event_time: start || null,
        end_time: end || null,
        arrival_time: arrival || null,
        title: title.trim(),
        front_id: frontId || null,
        notes: notes.trim() || null,
      })
    } catch {
      // exibido via `error`
    }
  }

  return (
    <form id="schedule-form" onSubmit={handleSubmit} className="space-y-4">
      <Field label="Evento" htmlFor="schedule_title" required>
        <Input
          id="schedule_title"
          required
          list="schedule-title-suggestions"
          placeholder="Ex.: Culto Domingo Noite"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <datalist id="schedule-title-suggestions">
          {TITLE_SUGGESTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>

      <Field label="Banda / frente responsável" htmlFor="schedule_front">
        <Select id="schedule_front" value={frontId} onChange={(e) => setFrontId(e.target.value)}>
          <option value="">— Nenhuma —</option>
          {fronts.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Data" htmlFor="schedule_date" required>
        <Input
          id="schedule_date"
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-3 gap-3">
        <Field label="Início" htmlFor="schedule_start">
          <Input
            id="schedule_start"
            type="time"
            value={start}
            onChange={(e) => changeStart(e.target.value)}
          />
        </Field>
        <Field label="Fim" htmlFor="schedule_end">
          <Input
            id="schedule_end"
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </Field>
        <Field label="Chegada" htmlFor="schedule_arrival">
          <Input
            id="schedule_arrival"
            type="time"
            value={arrival}
            onChange={(e) => {
              setArrival(e.target.value)
              setArrivalTouched(true)
            }}
          />
        </Field>
      </div>
      <p className="-mt-2 text-xs text-fg-muted">
        Fim é opcional. A chegada é preenchida 1h antes do início.
      </p>

      <Field
        label="Observações"
        htmlFor="schedule_notes"
        hint="Aparece na consulta pública (ex.: repertório, passagem de som)."
      >
        <Textarea id="schedule_notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <ErrorAlert error={error} />
    </form>
  )
}

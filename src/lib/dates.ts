// Datas do banco chegam como 'YYYY-MM-DD' (sem fuso). Montamos a data no fuso local
// para não "voltar um dia" ao converter.

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

/** "domingo, 14 de dezembro" */
export function formatDateLong(value: string): string {
  return parseISODate(value).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

/** "14/12/2026" */
export function formatDateShort(value: string): string {
  return parseISODate(value).toLocaleDateString('pt-BR')
}

/** "dom" */
export function formatWeekdayShort(value: string): string {
  return parseISODate(value).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
}

/** '19:30:00' -> '19h30' */
export function formatTime(value: string | null): string {
  if (!value) return ''
  const [h, m] = value.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}

/** '19h30' ou '16h–21h' */
export function formatTimeRange(start: string | null, end: string | null): string {
  if (!start) return ''
  return end ? `${formatTime(start)}–${formatTime(end)}` : formatTime(start)
}

/** '19:30' -> '18:30' (horário de chegada padrão: 1h antes) */
export function oneHourBefore(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const total = (h * 60 + m - 60 + 24 * 60) % (24 * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function addDays(value: string, days: number): string {
  const date = parseISODate(value)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

/** Segunda-feira da semana (semanas de segunda a domingo) */
export function mondayOf(value: string): string {
  const day = parseISODate(value).getDay() // 0 = domingo
  return addDays(value, -((day + 6) % 7))
}

/** "07/12" */
export function formatDayMonth(value: string): string {
  return parseISODate(value).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

export type MonthRef = { year: number; month: number } // month: 0-11

export function currentMonth(): MonthRef {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() }
}

export function shiftMonth({ year, month }: MonthRef, delta: number): MonthRef {
  const date = new Date(year, month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function monthRange({ year, month }: MonthRef): { from: string; to: string } {
  return {
    from: toISODate(new Date(year, month, 1)),
    to: toISODate(new Date(year, month + 1, 0)),
  }
}

/** "dezembro de 2026" */
export function formatMonth({ year, month }: MonthRef): string {
  return new Date(year, month, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

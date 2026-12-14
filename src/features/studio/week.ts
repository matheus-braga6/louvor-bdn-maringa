import { addDays, mondayOf, parseISODate, toISODate } from '@/lib/dates'

export type ResetSettings = { reset_weekday: number; reset_time: string }

/** Padrão: domingo 23:59:59 (enquanto a configuração carrega). */
export const DEFAULT_RESET: ResetSettings = { reset_weekday: 7, reset_time: '23:59:59' }

export const WEEKDAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

/** Momento do reset na semana que começa em `monday` (horário local). */
function resetMoment(monday: string, settings: ResetSettings): Date {
  const date = parseISODate(addDays(monday, settings.reset_weekday - 1))
  const [h, m, s = 0] = settings.reset_time.split(':').map(Number)
  date.setHours(h, m, s, 0)
  return date
}

/**
 * Semana (segunda-feira) que a agenda mostra agora.
 * No reset, a agenda passa para a semana que começa na segunda seguinte
 * (ou na própria segunda, se o reset for numa segunda-feira).
 */
export function activeWeekStart(now: Date, settings: ResetSettings): string {
  const monday = mondayOf(toISODate(now))
  let last = resetMoment(monday, settings)
  if (now < last) last = resetMoment(addDays(monday, -7), settings)
  const lastDate = toISODate(last)
  return settings.reset_weekday === 1 ? lastDate : addDays(mondayOf(lastDate), 7)
}

/** Próximo reset depois de `now`. */
export function nextReset(now: Date, settings: ResetSettings): Date {
  const monday = mondayOf(toISODate(now))
  const thisWeek = resetMoment(monday, settings)
  return now < thisWeek ? thisWeek : resetMoment(addDays(monday, 7), settings)
}

/** "domingo às 23h59m59s" */
export function describeReset(settings: ResetSettings): string {
  const [h, m, s] = settings.reset_time.split(':')
  const time = `${Number(h)}h${m !== '00' || (s && s !== '00') ? m : ''}${s && s !== '00' ? `m${s}s` : ''}`
  return `${WEEKDAYS[settings.reset_weekday - 1].toLowerCase()} às ${time}`
}

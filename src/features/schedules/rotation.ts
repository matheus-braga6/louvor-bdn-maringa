import { addDays, mondayOf, parseISODate } from '@/lib/dates'

// Rodízio semanal das bandas principais (segunda a domingo), na ordem de
// ministry_fronts.rotation_order: 1 → 2 → 3 → 4 → 1...
// Referência: a semana de 07/12/2026 é da banda de rotation_order 3 (Banda 03).
// Precisa bater com scripts/generate-schedules.mjs.
const ANCHOR_MONDAY = '2026-12-07'
const ANCHOR_ORDER = 3

/** rotation_order (1–4) da banda principal da semana que contém a data */
export function weekRotationOrder(date: string): number {
  const monday = parseISODate(mondayOf(date)).getTime()
  const anchor = parseISODate(ANCHOR_MONDAY).getTime()
  const weeks = Math.round((monday - anchor) / (7 * 86_400_000))
  return ((((ANCHOR_ORDER - 1 + weeks) % 4) + 4) % 4) + 1
}

export type Week<T> = { monday: string; sunday: string; rotationOrder: number; items: T[] }

/** Agrupa itens (já ordenados por data) em semanas de segunda a domingo. */
export function groupByWeek<T extends { event_date: string }>(items: T[]): Week<T>[] {
  const weeks: Week<T>[] = []
  for (const item of items) {
    const monday = mondayOf(item.event_date)
    let week = weeks[weeks.length - 1]
    if (!week || week.monday !== monday) {
      week = {
        monday,
        sunday: addDays(monday, 6),
        rotationOrder: weekRotationOrder(monday),
        items: [],
      }
      weeks.push(week)
    }
    week.items.push(item)
  }
  return weeks
}

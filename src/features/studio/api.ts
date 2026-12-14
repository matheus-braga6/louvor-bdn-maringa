import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays } from '@/lib/dates'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types'

type FrontRef = { id: string; name: string; color: string }

/** Um horário da agenda: vindo do padrão (bookingId null) ou da semana alterada. */
export type StudioEntry = {
  key: string
  bookingId: string | null
  date: string
  start_time: string
  end_time: string
  title: string
  notes: string | null
  front: FrontRef | null
}

type StudioDefault = {
  id: string
  weekday: number
  start_time: string
  end_time: string
  title: string
  front: FrontRef | null
}

/** Horários padrão aplicados a uma semana (weekStart = segunda-feira). */
export function defaultEntries(weekStart: string, defaults: StudioDefault[]): StudioEntry[] {
  return defaults.map((d) => ({
    key: `padrao-${d.id}`,
    bookingId: null,
    date: addDays(weekStart, d.weekday - 1),
    start_time: d.start_time,
    end_time: d.end_time,
    title: d.title,
    notes: null,
    front: d.front,
  }))
}

export const studioKeys = {
  all: ['studio'] as const,
  week: (weekStart: string) => ['studio', 'week', weekStart] as const,
}

/**
 * Agenda de uma semana (weekStart = segunda-feira).
 * Semana sem alteração manual mostra os horários padrão.
 */
export function useStudioWeek(weekStart: string) {
  return useQuery({
    queryKey: studioKeys.week(weekStart),
    queryFn: async () => {
      const frontSelect = '*, front:ministry_fronts(id, name, color)' as const
      const [week, bookings, defaults] = await Promise.all([
        supabase
          .from('studio_weeks')
          .select('week_start')
          .eq('week_start', weekStart)
          .maybeSingle(),
        supabase
          .from('studio_bookings')
          .select(frontSelect)
          .eq('week_start', weekStart)
          .order('booking_date')
          .order('start_time'),
        supabase.from('studio_defaults').select(frontSelect).order('weekday').order('start_time'),
      ])
      if (week.error) throw week.error
      if (bookings.error) throw bookings.error
      if (defaults.error) throw defaults.error

      const customized = week.data !== null
      const entries: StudioEntry[] = customized
        ? bookings.data.map((b) => ({
            key: b.id,
            bookingId: b.id,
            date: b.booking_date,
            start_time: b.start_time,
            end_time: b.end_time,
            title: b.title,
            notes: b.notes,
            front: b.front,
          }))
        : defaultEntries(weekStart, defaults.data)

      return { customized, entries, defaults: defaults.data }
    },
  })
}

function useInvalidateStudio() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: studioKeys.all })
}

/**
 * Salva a semana inteira de uma vez (botão "Salvar" do modo de edição):
 * marca a semana como alterada e troca todos os horários dela pelos da tela.
 */
export function useSaveWeek() {
  const invalidate = useInvalidateStudio()
  return useMutation({
    mutationFn: async ({ weekStart, entries }: { weekStart: string; entries: StudioEntry[] }) => {
      const { error: weekError } = await supabase
        .from('studio_weeks')
        .upsert({ week_start: weekStart }, { onConflict: 'week_start', ignoreDuplicates: true })
      if (weekError) throw weekError

      const { error: deleteError } = await supabase
        .from('studio_bookings')
        .delete()
        .eq('week_start', weekStart)
      if (deleteError) throw deleteError

      if (entries.length === 0) return
      const { error } = await supabase.from('studio_bookings').insert(
        entries.map((e) => ({
          week_start: weekStart,
          booking_date: e.date,
          start_time: e.start_time,
          end_time: e.end_time,
          title: e.title,
          front_id: e.front?.id ?? null,
          notes: e.notes,
        })),
      )
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

// ---------------------------------------------------------------------------
// Admin: configuração do reset e horários fixos
// ---------------------------------------------------------------------------

export function useStudioSettings() {
  return useQuery({
    queryKey: [...studioKeys.all, 'settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('studio_settings')
        .select('reset_weekday, reset_time')
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useUpdateStudioSettings() {
  const invalidate = useInvalidateStudio()
  return useMutation({
    mutationFn: async (values: { reset_weekday: number; reset_time: string }) => {
      const { error } = await supabase.from('studio_settings').update(values).eq('id', true)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useStudioDefaults() {
  return useQuery({
    queryKey: [...studioKeys.all, 'defaults'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('studio_defaults')
        .select('*, front:ministry_fronts(id, name, color)')
        .order('weekday')
        .order('start_time')
      if (error) throw error
      return data
    },
  })
}

export type StudioDefaultRow = NonNullable<ReturnType<typeof useStudioDefaults>['data']>[number]

export function useSaveStudioDefault() {
  const invalidate = useInvalidateStudio()
  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id?: string
      values: TablesInsert<'studio_defaults'>
    }) => {
      const query = id
        ? supabase.from('studio_defaults').update(values).eq('id', id)
        : supabase.from('studio_defaults').insert(values)
      const { error } = await query
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useDeleteStudioDefault() {
  const invalidate = useInvalidateStudio()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('studio_defaults').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

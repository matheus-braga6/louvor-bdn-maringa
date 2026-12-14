import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { todayISO } from '@/lib/dates'
import { supabase } from '@/lib/supabase'
import type { TablesInsert, TablesUpdate } from '@/types'

type Range = { from: string; to: string }

export const scheduleKeys = {
  all: ['schedules'] as const,
  list: (range: Range) => ['schedules', 'list', range.from, range.to] as const,
  upcoming: ['schedules', 'upcoming'] as const,
  detail: (id: string) => ['schedules', 'detail', id] as const,
  published: (range: Range) => ['schedules', 'published', range.from, range.to] as const,
}

// ---------------------------------------------------------------------------
// Consultas (admin)
// ---------------------------------------------------------------------------

const listSelect = '*, front:ministry_fronts(id, name, color)' as const

export function useSchedules(range: Range) {
  return useQuery({
    queryKey: scheduleKeys.list(range),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select(listSelect)
        .gte('event_date', range.from)
        .lte('event_date', range.to)
        .order('event_date')
        .order('event_time', { nullsFirst: true })
        .order('title')
      if (error) throw error
      return data
    },
  })
}

export type ScheduleListItem = NonNullable<ReturnType<typeof useSchedules>['data']>[number]

export function useUpcomingSchedules(limit = 5) {
  return useQuery({
    queryKey: [...scheduleKeys.upcoming, limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select(listSelect)
        .gte('event_date', todayISO())
        .order('event_date')
        .order('event_time', { nullsFirst: true })
        .order('title')
        .limit(limit)
      if (error) throw error
      return data
    },
  })
}

export function useSchedule(id: string) {
  return useQuery({
    queryKey: scheduleKeys.detail(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select('*, front:ministry_fronts(id, name, color), schedule_assignments(*)')
        .eq('id', id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

// ---------------------------------------------------------------------------
// Formação das bandas (funciona para visitante e admin)
// ---------------------------------------------------------------------------

/**
 * Tudo o que é preciso para montar a equipe de um evento: frentes com funções e
 * liderança, quem toca o quê (member_roles) e os nomes. A chave fica sob ['members']
 * para ser atualizada junto quando membros/frentes mudam.
 */
export function useRosterSources() {
  return useQuery({
    queryKey: ['members', 'roster-sources'],
    queryFn: async () => {
      const [fronts, memberRoles, members] = await Promise.all([
        supabase
          .from('ministry_fronts')
          .select(
            'id, name, description, color, sort_order, rotation_order, leader_member_id, music_director_member_id, ministry_roles(id, name, sort_order)',
          )
          .order('sort_order')
          .order('sort_order', { referencedTable: 'ministry_roles' })
          .order('name', { referencedTable: 'ministry_roles' }),
        supabase.from('member_roles').select('member_id, role_id'),
        supabase.from('members').select('id, full_name, nickname, active'),
      ])
      if (fronts.error) throw fronts.error
      if (memberRoles.error) throw memberRoles.error
      if (members.error) throw members.error
      return { fronts: fronts.data, memberRoles: memberRoles.data, members: members.data }
    },
  })
}

export type RosterSources = NonNullable<ReturnType<typeof useRosterSources>['data']>

// ---------------------------------------------------------------------------
// Consulta pública
// ---------------------------------------------------------------------------

const publishedSelect =
  'id, event_date, event_time, end_time, arrival_time, title, notes, front_id, custom_roster, schedule_assignments(role_id, member_id)' as const

export function usePublishedSchedules(range: Range) {
  return useQuery({
    queryKey: scheduleKeys.published(range),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select(publishedSelect)
        .eq('status', 'published')
        .gte('event_date', range.from)
        .lte('event_date', range.to)
        .order('event_date')
        .order('event_time', { nullsFirst: true })
        .order('title')
      if (error) throw error
      return data
    },
  })
}

export type PublishedSchedule = NonNullable<
  ReturnType<typeof usePublishedSchedules>['data']
>[number]

// ---------------------------------------------------------------------------
// Mutações
// ---------------------------------------------------------------------------

function useInvalidateSchedules() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
}

async function clearAssignments(scheduleId: string) {
  const { error } = await supabase
    .from('schedule_assignments')
    .delete()
    .eq('schedule_id', scheduleId)
  if (error) throw error
}

export function useCreateSchedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (values: TablesInsert<'schedules'>) => {
      const { data, error } = await supabase.from('schedules').insert(values).select().single()
      if (error) throw error
      return data
    },
    onSuccess: invalidate,
  })
}

export function useUpdateSchedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async ({
      id,
      values,
      resetRoster = false,
    }: {
      id: string
      values: TablesUpdate<'schedules'>
      /** ao trocar a banda, a equipe editada deixa de fazer sentido */
      resetRoster?: boolean
    }) => {
      if (resetRoster) await clearAssignments(id)
      const { error } = await supabase
        .from('schedules')
        .update(resetRoster ? { ...values, custom_roster: false } : values)
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useDeleteSchedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('schedules').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

/** Passa a editar a equipe só deste evento, partindo da formação atual da banda. */
export function useCustomizeRoster() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async ({
      scheduleId,
      entries,
    }: {
      scheduleId: string
      entries: { role_id: string; member_id: string }[]
    }) => {
      if (entries.length > 0) {
        const { error } = await supabase.from('schedule_assignments').upsert(
          entries.map((e) => ({ ...e, schedule_id: scheduleId })),
          { onConflict: 'schedule_id,role_id,member_id', ignoreDuplicates: true },
        )
        if (error) throw error
      }
      const { error } = await supabase
        .from('schedules')
        .update({ custom_roster: true })
        .eq('id', scheduleId)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

/** Volta o evento para a formação da banda (descarta a equipe editada). */
export function useResetRoster() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (scheduleId: string) => {
      await clearAssignments(scheduleId)
      const { error } = await supabase
        .from('schedules')
        .update({ custom_roster: false })
        .eq('id', scheduleId)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useAddAssignment() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (values: TablesInsert<'schedule_assignments'>) => {
      const { error } = await supabase.from('schedule_assignments').insert(values)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useRemoveAssignment() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('schedule_assignments').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

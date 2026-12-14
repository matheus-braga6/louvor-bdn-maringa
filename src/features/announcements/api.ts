import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types'

export type Announcement = Tables<'announcements'>

export const announcementKeys = {
  all: ['announcements'] as const,
}

/** Fixados primeiro, depois do mais novo para o mais antigo. Visitante só recebe os vigentes. */
export function useAnnouncements() {
  return useQuery({
    queryKey: announcementKeys.all,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('pinned', { ascending: false })
        .order('published_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useSaveAnnouncement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: TablesInsert<'announcements'> }) => {
      const query = id
        ? supabase.from('announcements').update(values).eq('id', id)
        : supabase.from('announcements').insert(values)
      const { error } = await query
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: announcementKeys.all }),
  })
}

export function useDeleteAnnouncement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('announcements').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: announcementKeys.all }),
  })
}

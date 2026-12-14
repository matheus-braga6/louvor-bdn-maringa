import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { MinistryFront, MinistryRole, TablesInsert, TablesUpdate } from '@/types'

export type FrontWithRoles = MinistryFront & { ministry_roles: MinistryRole[] }

export const ministryKeys = {
  fronts: ['ministry', 'fronts'] as const,
}

/** Frentes com suas funções, já ordenadas. */
export function useFronts() {
  return useQuery({
    queryKey: ministryKeys.fronts,
    queryFn: async (): Promise<FrontWithRoles[]> => {
      const { data, error } = await supabase
        .from('ministry_fronts')
        .select('*, ministry_roles(*)')
        .order('sort_order')
        .order('name')
        .order('sort_order', { referencedTable: 'ministry_roles' })
        .order('name', { referencedTable: 'ministry_roles' })
      if (error) throw error
      return data
    },
  })
}

function useInvalidateMinistry() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ministryKeys.fronts }),
      queryClient.invalidateQueries({ queryKey: ['members'] }),
    ])
}

export function useSaveFront() {
  const invalidate = useInvalidateMinistry()
  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id?: string
      values: TablesInsert<'ministry_fronts'>
    }) => {
      const query = id
        ? supabase.from('ministry_fronts').update(values).eq('id', id)
        : supabase.from('ministry_fronts').insert(values)
      const { error } = await query
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

/** Atualiza só alguns campos da frente (ex.: líder e diretor musical). */
export function useUpdateFront() {
  const invalidate = useInvalidateMinistry()
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: TablesUpdate<'ministry_fronts'> }) => {
      const { error } = await supabase.from('ministry_fronts').update(values).eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useDeleteFront() {
  const invalidate = useInvalidateMinistry()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('ministry_fronts').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useSaveRole() {
  const invalidate = useInvalidateMinistry()
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: TablesInsert<'ministry_roles'> }) => {
      const query = id
        ? supabase.from('ministry_roles').update(values).eq('id', id)
        : supabase.from('ministry_roles').insert(values)
      const { error } = await query
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useDeleteRole() {
  const invalidate = useInvalidateMinistry()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('ministry_roles').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

/** Define exatamente quais membros estão habilitados em uma função. */
export function useSetRoleMembers() {
  const invalidate = useInvalidateMinistry()
  return useMutation({
    mutationFn: async ({ roleId, memberIds }: { roleId: string; memberIds: string[] }) => {
      let remove = supabase.from('member_roles').delete().eq('role_id', roleId)
      if (memberIds.length > 0) remove = remove.not('member_id', 'in', `(${memberIds.join(',')})`)
      const { error: removeError } = await remove
      if (removeError) throw removeError

      if (memberIds.length > 0) {
        const { error } = await supabase.from('member_roles').upsert(
          memberIds.map((member_id) => ({ member_id, role_id: roleId })),
          { onConflict: 'member_id,role_id', ignoreDuplicates: true },
        )
        if (error) throw error
      }
    },
    onSuccess: invalidate,
  })
}

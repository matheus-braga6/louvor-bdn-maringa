import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Member, TablesInsert } from '@/types'

export type MemberWithRoles = Member & { member_roles: { role_id: string }[] }

export const memberKeys = {
  all: ['members'] as const,
}

/** Nome exibido nas escalas: apelido, se houver; senão o nome completo. */
export function displayName(member: { full_name: string; nickname: string | null }): string {
  return member.nickname?.trim() || member.full_name
}

export function useMembers() {
  return useQuery({
    queryKey: memberKeys.all,
    queryFn: async (): Promise<MemberWithRoles[]> => {
      const { data, error } = await supabase
        .from('members')
        .select('*, member_roles(role_id)')
        .order('full_name')
      if (error) throw error
      return data
    },
  })
}

type SaveMemberInput = {
  id?: string
  values: TablesInsert<'members'>
  roleIds: string[]
}

export function useSaveMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values, roleIds }: SaveMemberInput) => {
      let memberId = id
      if (memberId) {
        const { error } = await supabase.from('members').update(values).eq('id', memberId)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('members').insert(values).select('id').single()
        if (error) throw error
        memberId = data.id
      }

      // Sincroniza as funções: remove as desmarcadas e insere as novas.
      let remove = supabase.from('member_roles').delete().eq('member_id', memberId)
      if (roleIds.length > 0) remove = remove.not('role_id', 'in', `(${roleIds.join(',')})`)
      const { error: removeError } = await remove
      if (removeError) throw removeError

      if (roleIds.length > 0) {
        const { error } = await supabase.from('member_roles').upsert(
          roleIds.map((role_id) => ({ member_id: memberId, role_id })),
          { onConflict: 'member_id,role_id', ignoreDuplicates: true },
        )
        if (error) throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: memberKeys.all }),
  })
}

export function useDeleteMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('members').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: memberKeys.all }),
  })
}

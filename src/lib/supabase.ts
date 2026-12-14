import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** false quando o .env.local ainda não foi preenchido: o app mostra a tela de configuração. */
export const isSupabaseConfigured = Boolean(url && key)

// Os valores de reserva só existem para o cliente poder ser criado; sem configuração
// o app não chega a fazer nenhuma chamada (ver main.tsx).
export const supabase = createClient<Database>(
  url || 'http://localhost:54321',
  key || 'placeholder-key',
)

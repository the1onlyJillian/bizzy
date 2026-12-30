import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Hanya URL dan anon key (publik) yang boleh ada di frontend.
// Service role key & API key AI hanya disimpan di environment Supabase Edge Functions.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

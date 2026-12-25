import { createClient } from '@supabase/supabase-js'

/**
 * Client Supabase côté navigateur — UNIQUEMENT la clé publique anon.
 * Aucune clé secrète (service_role, QWEN_API_KEY) ne doit exister ici.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url?.trim() && anonKey?.trim())

export const supabase = isSupabaseConfigured
  ? createClient(url!.trim(), anonKey!.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null

export function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase n’est pas configuré. Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans .env.local.',
    )
  }
  return supabase
}

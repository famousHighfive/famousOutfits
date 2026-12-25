import { createClient } from '@supabase/supabase-js'

/**
 * Client Supabase — UNIQUEMENT la clé publique (anon) côté React.
 * Jamais la clé secrète (service_role) dans le code front.
 * Sans variables d'environnement, l'app fonctionne en mode démo (localStorage).
 * Voir .env.example et supabase/migrations.sql.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase = url && anon ? createClient(url, anon) : null
export const isSupabaseConfigured = Boolean(supabase)

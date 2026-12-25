import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** True when Supabase env vars are configured. Callers should skip auth when false. */
export const isSupabaseConfigured = Boolean(url && key)

/**
 * Returns a browser Supabase client, or null when env vars are absent.
 *
 * Returning null (instead of throwing) keeps `next build` from crashing during
 * prerendering on a machine/CI without secrets: pages simply render as
 * logged-out. Never construct the client at module scope for this reason.
 */
export function createClient(): SupabaseClient | null {
  if (!url || !key) {
    if (typeof window !== 'undefined') {
      console.warn('[supabase] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY belum diset — fitur login, bookmark, history, dan chat dinonaktifkan.')
    }
    return null
  }
  return createBrowserClient(url, key)
}

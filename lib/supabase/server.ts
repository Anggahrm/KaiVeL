import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** True when Supabase env vars are configured. */
export const isSupabaseConfigured = Boolean(url && key)

/**
 * Server-side Supabase client, or null when env vars are absent.
 *
 * Returning null keeps `next build` and any page that doesn't need auth from
 * crashing when secrets haven't been provisioned yet.
 */
export async function createClient(): Promise<SupabaseClient | null> {
  if (!url || !key) return null

  const cookieStore = await cookies()

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {}
      },
    },
  })
}

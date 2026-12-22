import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Null when the build has no Supabase config: the solo app still works, Squad shows a notice. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        // PKCE puts the magic-link code in ?code=, which plays nicely with the hash router.
        auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        realtime: { params: { eventsPerSecond: 5 } },
      })
    : null

export const squadEnabled = supabase !== null

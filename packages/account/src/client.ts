import { createClient } from '@supabase/supabase-js'
import type { SupabaseClientOptions } from '@supabase/supabase-js'

export function createHaruAuthClient(
  url: string | undefined,
  publishableKey: string | undefined,
  auth: SupabaseClientOptions<'public'>['auth'],
) {
  if (!url || !publishableKey) return null
  return createClient(url, publishableKey, {
    auth: { flowType: 'pkce', persistSession: true, ...auth },
  })
}

export type AuthClient = NonNullable<ReturnType<typeof createHaruAuthClient>>

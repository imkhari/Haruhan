import { createHaruAuthClient } from '@haru/account'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const authClient = url && publishableKey
  ? createHaruAuthClient(url, publishableKey, { detectSessionInUrl: true })
  : null

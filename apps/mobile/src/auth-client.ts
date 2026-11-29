import 'react-native-url-polyfill/auto'
import Storage from 'expo-sqlite/kv-store'
import { createHaruAuthClient } from '@haru/account'
import { enableOAuthCrypto } from './oauth-crypto'

if (process.env.EXPO_PUBLIC_SUPABASE_URL) enableOAuthCrypto()

export const authClient = createHaruAuthClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { storage: Storage, detectSessionInUrl: false, autoRefreshToken: false },
)

export const googleCallback = 'haru://auth/callback'

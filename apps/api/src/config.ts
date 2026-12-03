import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export interface ApiConfig {
  readonly dictionaryApiKey?: string
  readonly databaseUrl: string
  readonly port: number
  readonly authSecret: string
  readonly corsOrigins: readonly string[]
}

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:4174',
  'http://127.0.0.1:4174',
  'http://localhost:8081',
  'http://127.0.0.1:8081',
] as const

const DEFAULT_ENV_PATH = fileURLToPath(new URL('../.env', import.meta.url))

export function loadLocalEnvFile(envPath = DEFAULT_ENV_PATH): void {
  if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath)
  }
}

export function loadApiConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const databaseUrl = env.DATABASE_URL?.trim()
  if (!databaseUrl) {
    throw new Error('Missing required environment variable DATABASE_URL.')
  }

  const authSecret = env.AUTH_SECRET?.trim()
  if (!authSecret || authSecret.length < 16) {
    throw new Error('Missing or too-short AUTH_SECRET (must be at least 16 characters).')
  }

  const rawPort = env.PORT?.trim() || '3001'
  const port = Number(rawPort)
  if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid PORT value: ${rawPort}`)
  }

  const corsOrigins = env.CORS_ORIGINS
    ? env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [...DEFAULT_CORS_ORIGINS]

  if (env.NODE_ENV === 'production') {
    if (authSecret.length < 32 || authSecret.startsWith('replace-with-')) {
      throw new Error('Production AUTH_SECRET must be a random secret of at least 32 characters.')
    }
    if (!env.CORS_ORIGINS?.trim() || corsOrigins.length === 0) {
      throw new Error('Production requires explicit CORS_ORIGINS.')
    }
  }
  for (const origin of corsOrigins) {
    let parsed: URL
    try { parsed = new URL(origin) } catch { throw new Error('Invalid CORS_ORIGINS: expected origins such as https://app.example.com.') }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
      throw new Error('Invalid CORS_ORIGINS: use origins without paths or credentials.')
    }
    if (env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
      throw new Error('Production CORS_ORIGINS must use HTTPS.')
    }
  }

  return {
    dictionaryApiKey: env.KRDICT_API_KEY?.trim() || undefined,
    databaseUrl,
    port,
    authSecret,
    corsOrigins,
  }
}

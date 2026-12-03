import { Pool } from 'pg'
import { createApiServer, purgeExpiredSessions } from './app'
import { loadApiConfig, loadLocalEnvFile } from './config'

loadLocalEnvFile()
const config = loadApiConfig()
const pool = new Pool({ connectionString: config.databaseUrl, connectionTimeoutMillis: 10_000, max: 5 })

const server = createApiServer({
  pool,
  dictionary: { apiKey: config.dictionaryApiKey },
  authSecret: config.authSecret,
  corsOrigins: config.corsOrigins,
  enableLogging: true,
  allowClientTimestamp: false,
})

const sessionCleanupTimer = setInterval(() => {
  void purgeExpiredSessions(pool).catch(() => {
    server.log.warn({ errCode: 'SESSION_CLEANUP_FAILED' }, 'Session cleanup failed; will retry next hour')
  })
}, 60 * 60 * 1000)
sessionCleanupTimer.unref()

const shutdown = async () => {
  clearInterval(sessionCleanupTimer)
  await server.close().catch(() => {})
  await pool.end().catch(() => {})
  process.exit(0)
}

process.on('SIGINT', () => {
  void shutdown()
})
process.on('SIGTERM', () => {
  void shutdown()
})

await server.listen({
  port: config.port,
  host: '0.0.0.0',
})

console.log(`Haru API listening on http://127.0.0.1:${config.port}`)

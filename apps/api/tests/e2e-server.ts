import { Pool } from 'pg'
import { createApiServer } from '../src/app'
import { runMigrations } from '../src/migrate'
import { startTemporaryPostgresCluster } from './pg-test-cluster'

const port = Number.parseInt(process.env.HARU_E2E_API_PORT || '3101', 10)
const authSecret = process.env.HARU_E2E_AUTH_SECRET || 'haru-e2e-postgres-session-secret-0123456789'

const cluster = await startTemporaryPostgresCluster('haru_e2e')
const pool = new Pool({ connectionString: cluster.databaseUrl })
await runMigrations(pool)

const server = createApiServer({
  pool,
  authSecret,
  corsOrigins: [
    'http://127.0.0.1:4173',
    'http://localhost:4173',
    'http://127.0.0.1:4174',
    'http://localhost:4174',
  ],
})

let shuttingDown = false
async function shutdown() {
  if (shuttingDown) return
  shuttingDown = true
  await server.close().catch(() => {})
  await pool.end().catch(() => {})
  await cluster.stop().catch(() => {})
  process.exit(0)
}

process.on('SIGINT', () => {
  void shutdown()
})
process.on('SIGTERM', () => {
  void shutdown()
})

await server.listen({ port, host: '127.0.0.1' })
console.log(`Haru E2E API ready on http://127.0.0.1:${port}`)

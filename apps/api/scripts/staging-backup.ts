import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { chmodSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Pool, type PoolClient } from 'pg'
import { startTemporaryPostgresCluster } from '../tests/pg-test-cluster'
import { runMigrations } from '../src/migrate'
import { backupDatabase, restoreDatabase } from './database-backup'

if (process.env.HARU_TEST_DATABASE_URL) throw new Error('Unset HARU_TEST_DATABASE_URL before this local restore rehearsal.')
const secretFile = resolve(process.env.STAGING_DATABASE_URL_FILE || '../../.local-backups/staging-database-url.txt')
chmodSync(secretFile, 0o600)
const databaseUrl = readFileSync(secretFile, 'utf8').trim()
const parsed = new URL(databaseUrl)
if (!parsed.hostname.endsWith('.neon.tech') || parsed.pathname !== '/neondb' || parsed.searchParams.get('sslmode') !== 'require') throw new Error('Expected the authorized TLS Neon staging database; no operation performed.')
// Neon recommends direct connections for dumps; retain raw identity to match the authorized endpoint.
const directUrl=new URL(databaseUrl)
directUrl.hostname=directUrl.hostname.replace('-pooler.', '.')
const source = new Pool({ connectionString: directUrl.toString(), max: 2, connectionTimeoutMillis: 15000, query_timeout: 30000, statement_timeout: 30000 })
const target = await startTemporaryPostgresCluster('haru_staging_restore_check')
const destination = new Pool({ connectionString: target.databaseUrl })
async function fingerprint(client: PoolClient | Pool) {
  await client.query("SET TIME ZONE 'UTC'")
  const tables = (await client.query<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows
  const result: Record<string, { rows: number; sha256: string }> = {}
  for (const { tablename } of tables) {
    const rows = (await client.query<{ row: string }>(`SELECT to_jsonb(t)::text AS row FROM "${tablename.replaceAll('"', '""')}" t ORDER BY to_jsonb(t)::text`)).rows
    result[tablename] = { rows: rows.length, sha256: createHash('sha256').update(JSON.stringify(rows)).digest('hex') }
  }
  return result
}
let client: PoolClient | undefined
let step="connect"
try {
  client = await source.connect()
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const snapshot = (await client.query<{ snapshot: string }>('SELECT pg_export_snapshot() AS snapshot')).rows[0].snapshot
  step='read-snapshot'
  const before = await fingerprint(client)
  const directory = resolve('../../.local-backups')
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const file = resolve(directory, `staging-before-004-${Date.now()}.dump`)
  console.log('Snapshot read; starting custom-format dump.')
  step='dump-snapshot'
  const manifest = backupDatabase(directUrl.toString(), file, snapshot)
  await client.query('COMMIT'); client.release(); client = undefined
  console.log('Dump created; restoring into isolated local database.')
  step='restore-local'
  await restoreDatabase(target.databaseUrl, file)
  step='compare-restored'
  assert.deepEqual(await fingerprint(destination), before)
  const migrations = (await destination.query('SELECT * FROM schema_migrations ORDER BY 1')).rows
  const cloneMigrations=await runMigrations(destination)
  assert.ok(cloneMigrations.includes('004_study_checkpoints.sql')||migrations.some((m)=>JSON.stringify(m).includes('004_study_checkpoints.sql')))
  const sourceIdentity=createHash('sha256').update(`${parsed.hostname}${parsed.pathname}`).digest('hex')
  const report = { sourceIdentity, cloneMigrations, status: 'staging-backup-restored-and-verified', source: 'authorized-neon-staging-read-only', restoreTarget: 'separate-local-temporary', file, manifest, tables: before, migrations, snapshotConsistent: true, sourceWrites: false }
  await writeFile(`${file}.verified.json`, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 })
  console.log(JSON.stringify(report, null, 2))
} catch (error) {
  console.error(JSON.stringify({step,name:error instanceof Error?error.name:'unknown',code:typeof error==='object'&&error&&'code' in error?error.code:undefined}))
  console.error('Staging backup/restore verification failed; no migration or staging write was performed. Credentials and underlying errors are not logged.')
  process.exitCode = 1
} finally {
  if (client) { await client.query('ROLLBACK').catch(() => {}); client.release() }
  await source.end(); await destination.end(); await target.stop()
}

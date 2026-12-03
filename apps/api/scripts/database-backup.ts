import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync, writeFileSync, chmodSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { Pool } from 'pg'

function binary(name: string) {
  for (const base of [process.env.POSTGRES_BIN_DIR, '/Applications/Postgres.app/Contents/Versions/latest/bin', '/opt/homebrew/opt/postgresql@18/bin']) {
    if (base && existsSync(join(base, name))) return join(base, name)
  }
  return name
}
function pgEnv(databaseUrl: string) {
  const url = new URL(databaseUrl)
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Expected a PostgreSQL connection URL.')
  return { ...process.env, PGHOST: url.hostname, PGPORT: url.port || '5432', PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password), PGDATABASE: decodeURIComponent(url.pathname.slice(1)), PGSSLMODE: url.searchParams.get('sslmode') || 'prefer', PGCONNECT_TIMEOUT: '15' }
}
export function backupDatabase(databaseUrl: string, file: string, snapshot?: string) {
  const output = resolve(file)
  if (existsSync(output) || existsSync(`${output}.json`)) throw new Error('Backup destination already exists; choose a new file.')
  const oldMask = process.umask(0o077)
  try {
    execFileSync(binary('pg_dump'), ['--format=custom', '--no-owner', '--no-acl', ...(snapshot ? ['--snapshot', snapshot] : []), '--file', output], { env: pgEnv(databaseUrl), stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 })
    chmodSync(output, 0o600)
    const manifest = { format: 'postgres-custom', createdAt: new Date().toISOString(), bytes: statSync(output).size, sha256: createHash('sha256').update(readFileSync(output)).digest('hex'), dumpVersion: execFileSync(binary('pg_dump'), ['--version'], { encoding: 'utf8' }).trim() }
    writeFileSync(`${output}.json`, `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600, flag: 'wx' })
    return manifest
  } finally { process.umask(oldMask) }
}
export async function restoreDatabase(databaseUrl: string, file: string) {
  const input = resolve(file)
  const manifest = JSON.parse(readFileSync(`${input}.json`, 'utf8')) as { sha256: string }
  if (createHash('sha256').update(readFileSync(input)).digest('hex') !== manifest.sha256) throw new Error('Backup checksum mismatch.')
  const pool = new Pool({ connectionString: databaseUrl, max: 1 })
  try {
    const result = await pool.query("SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%' AND c.relkind IN ('r','p','v','m','S','f') LIMIT 1")
    if (result.rowCount) throw new Error('Restore requires a separate empty database. Existing relations were found.')
    try {
      execFileSync(binary('pg_restore'), ['--exit-on-error', '--single-transaction', '--no-owner', '--no-acl', '--dbname', decodeURIComponent(new URL(databaseUrl).pathname.slice(1)), input], { env: pgEnv(databaseUrl), stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 })
    } catch (error) {
      const stderr=typeof error==='object'&&error&&'stderr' in error?String(error.stderr):''
      const first=stderr.split('\n').find((line)=>line.includes('ERROR:'))?.replace(/"[^"]*"/g,'"object"').replace(/'[^']*'/g,"'value'").slice(0,200)??'unclassified pg_restore error'
      throw Object.assign(new Error('Restore failed.'), {code:first})
    }
  } finally { await pool.end() }
}
export async function runBackupCommand(args: string[]) {
  const [mode, file] = args
  if (!file || !['backup', 'restore'].includes(mode)) throw new Error('Usage: database-backup.ts backup|restore /absolute/path.dump')
  const databaseUrl = mode === 'backup' ? process.env.DATABASE_URL : process.env.RESTORE_DATABASE_URL
  if (!databaseUrl) throw new Error(mode === 'backup' ? 'DATABASE_URL is required.' : 'RESTORE_DATABASE_URL is required.')
  await mkdir(dirname(resolve(file)), { recursive: true, mode: 0o700 })
  if (mode === 'backup') console.log(JSON.stringify({ status: 'backup-created', ...backupDatabase(databaseUrl, file) }))
  else { await restoreDatabase(databaseUrl, file); console.log(JSON.stringify({ status: 'restored-to-empty-database' })) }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runBackupCommand(process.argv.slice(2)).catch(() => { console.error('Database operation failed. Check the connection, server/client versions, file permissions and empty restore target. Credentials are not logged.'); process.exitCode = 1 })
}

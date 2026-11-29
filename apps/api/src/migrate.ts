import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Pool } from 'pg'

const MIGRATION_LOCK_KEY = 8421001
const DEFAULT_MIGRATIONS_DIR = fileURLToPath(new URL('../migrations', import.meta.url))

export async function runMigrations(
  pool: Pool,
  migrationsDir = DEFAULT_MIGRATIONS_DIR,
): Promise<readonly string[]> {
  const entries = await readdir(migrationsDir, { withFileTypes: true })
  const migrationFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b))

  const appliedNow: string[] = []
  const client = await pool.connect()

  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_KEY])
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)

    const existing = await client.query<{ id: string }>('SELECT id FROM schema_migrations')
    const appliedSet = new Set(existing.rows.map((row) => row.id))

    for (const fileName of migrationFiles) {
      if (appliedSet.has(fileName)) continue
      const sql = await readFile(join(migrationsDir, fileName), 'utf8')
      await client.query('BEGIN')
      try {
        await client.query(sql)
        await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [fileName])
        await client.query('COMMIT')
        appliedNow.push(fileName)
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      }
    }

    return appliedNow
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY]).catch(() => {})
    client.release()
  }
}

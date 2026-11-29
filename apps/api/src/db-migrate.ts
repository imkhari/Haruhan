import { Pool } from 'pg'
import { loadLocalEnvFile } from './config'
import { runMigrations } from './migrate'

loadLocalEnvFile()

const databaseUrl = process.env.DATABASE_URL?.trim()
if (!databaseUrl) {
  console.error('Missing required environment variable DATABASE_URL.')
  process.exit(1)
}

const pool = new Pool({ connectionString: databaseUrl })

try {
  const applied = await runMigrations(pool)
  if (applied.length === 0) {
    console.log('Database schema is already up to date.')
  } else {
    console.log(`Applied migrations: ${applied.join(', ')}`)
  }
} finally {
  await pool.end()
}

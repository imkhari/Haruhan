import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export interface TempPostgresCluster {
  readonly databaseUrl: string
  readonly port: number
  stop(): Promise<void>
}

function findPostgresBinary(name: string): string {
  const candidates = [
    process.env.POSTGRES_BIN_DIR ? join(process.env.POSTGRES_BIN_DIR, name) : '',
    `/Applications/Postgres.app/Contents/Versions/latest/bin/${name}`,
    `/opt/homebrew/opt/postgresql@18/bin/${name}`,
    `/opt/homebrew/opt/postgresql@17/bin/${name}`,
    `/opt/homebrew/opt/postgresql@16/bin/${name}`,
    `/usr/local/opt/postgresql@17/bin/${name}`,
    `/usr/local/opt/postgresql@16/bin/${name}`,
    `/usr/lib/postgresql/17/bin/${name}`,
    `/usr/lib/postgresql/16/bin/${name}`,
  ].filter(Boolean)

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }
  return name
}

function allocateEphemeralPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        server.close()
        reject(new Error('Failed to allocate ephemeral TCP port for PostgreSQL'))
        return
      }
      const { port } = address
      server.close((closeError) => {
        if (closeError) reject(closeError)
        else resolve(port)
      })
    })
  })
}

export async function startTemporaryPostgresCluster(databaseName = 'haru_test'): Promise<TempPostgresCluster> {
  const existingUrl = process.env.HARU_TEST_DATABASE_URL?.trim()
  if (existingUrl) {
    return {
      databaseUrl: existingUrl,
      port: Number(new URL(existingUrl).port || 5432),
      async stop() {},
    }
  }

  const initdbBin = findPostgresBinary('initdb')
  const pgCtlBin = findPostgresBinary('pg_ctl')
  const createdbBin = findPostgresBinary('createdb')

  const port = await allocateEphemeralPort()
  const dataDir = mkdtempSync(join(tmpdir(), 'haru-pg-'))
  const logFile = join(dataDir, 'postgres.log')

  try {
    execFileSync(
      initdbBin,
      ['-D', dataDir, '-U', 'postgres', '-A', 'trust', '--encoding=UTF8', '--locale=C'],
      { stdio: 'pipe' },
    )

    execFileSync(
      pgCtlBin,
      [
        '-D',
        dataDir,
        '-l',
        logFile,
        '-w',
        '-o',
        `-p ${port} -h 127.0.0.1 -k ${dataDir} -F`,
        'start',
      ],
      { stdio: 'pipe' },
    )

    execFileSync(
      createdbBin,
      ['-h', '127.0.0.1', '-p', String(port), '-U', 'postgres', databaseName],
      { stdio: 'pipe' },
    )
  } catch (error) {
    rmSync(dataDir, { recursive: true, force: true })
    throw error
  }

  const databaseUrl = `postgresql://postgres@127.0.0.1:${port}/${databaseName}`

  return {
    databaseUrl,
    port,
    async stop() {
      try {
        execFileSync(pgCtlBin, ['-D', dataDir, '-m', 'immediate', '-w', 'stop'], {
          stdio: 'pipe',
        })
      } catch {
        // Ignore errors if cluster was already stopped during error recovery
      } finally {
        rmSync(dataDir, { recursive: true, force: true })
      }
    },
  }
}

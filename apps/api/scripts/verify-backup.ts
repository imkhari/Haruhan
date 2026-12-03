import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Pool } from 'pg'
import { createApiServer } from '../src/app'
import { runMigrations } from '../src/migrate'
import { startTemporaryPostgresCluster } from '../tests/pg-test-cluster'
import { backupDatabase, restoreDatabase } from './database-backup'

// Never use a caller's database: both sides are disposable, isolated local clusters.
if (process.env.HARU_TEST_DATABASE_URL) throw new Error('Unset HARU_TEST_DATABASE_URL: restore rehearsal only supports its own temporary clusters.')
const source = await startTemporaryPostgresCluster('haru_backup_source')
const target = await startTemporaryPostgresCluster('haru_backup_restore')
const sourcePool = new Pool({ connectionString: source.databaseUrl })
const targetPool = new Pool({ connectionString: target.databaseUrl })
const secret = 'local-backup-rehearsal-auth-secret-0123456789'
const sourceApp = createApiServer({ pool: sourcePool, authSecret: secret })
const restoredApp = createApiServer({ pool: targetPool, authSecret: secret })
async function fingerprint(pool: Pool) {
  const tables = await pool.query<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")
  const result: Record<string, { rows: number; sha256: string }> = {}
  for (const { tablename } of tables.rows) {
    const name = tablename.replaceAll('"', '""')
    const rows = (await pool.query<{ row: string }>(`SELECT to_jsonb(t)::text AS row FROM "${name}" t ORDER BY to_jsonb(t)::text`)).rows
    result[tablename] = { rows: rows.length, sha256: createHash('sha256').update(JSON.stringify(rows)).digest('hex') }
  }
  return result
}
try {
  await runMigrations(sourcePool)
  const guest = (await sourceApp.inject({ method: 'POST', url: '/auth/guest', payload: {} })).json()
  const registration = await sourceApp.inject({ method: 'POST', url: '/auth/register', headers: {authorization: `Bearer ${guest.token}`}, payload: { email: 'backup-rehearsal@example.test', password: 'local-backup-password-123' } })
  assert.equal(registration.statusCode, 201)
  const account = registration.json()
  const headers = { authorization: `Bearer ${account.token}` }
  const vocab = JSON.parse(readFileSync(new URL('../../../packages/content/data/vocab.json', import.meta.url), 'utf8')).items[0]
  const uid = guest.user.id
  assert.equal(account.user.id, uid)
  const catalog = JSON.parse(readFileSync(new URL('../../../packages/content/data/catalog.json', import.meta.url), 'utf8'))
  const textbook = JSON.parse(readFileSync(new URL('../../../packages/content/data/textbook.json', import.meta.url), 'utf8'))
  const unit = textbook.units[0], word = unit.vocab[0], grammar = unit.grammar[0]
  await sourcePool.query('INSERT INTO lesson_progress(user_id,lesson_id) VALUES ($1,$2)', [uid, catalog.lessons[0].id])
  await sourcePool.query('INSERT INTO learning_preferences(user_id,show_romanization,audio_speed,text_scale) VALUES ($1,false,0.8,\'large\') ON CONFLICT(user_id) DO UPDATE SET show_romanization=false,audio_speed=0.8,text_scale=\'large\'', [uid])
  await sourcePool.query('INSERT INTO vocab_progress(user_id,vocab_id,topic_id) VALUES($1,$2,$3)', [uid, vocab.id, vocab.topicId])
  await sourcePool.query('INSERT INTO review_records(user_id,item_type,item_id,correct_streak) VALUES($1,\'textbook_vocab\',$2,2)', [uid, word.id])
  await sourcePool.query('INSERT INTO textbook_unit_progress(user_id,unit_id) VALUES($1,$2)', [uid, unit.id])
  await sourcePool.query('INSERT INTO textbook_vocab_states(user_id,vocab_id,unit_id,status) VALUES($1,$2,$3,\'known\')', [uid, word.id, unit.id])
  assert.equal((await sourceApp.inject({ method: 'PUT', url: `/study/grammar/${unit.id}/${grammar.id}`, headers, payload: {} })).statusCode, 200)
  const draft = { schemaVersion: 1, module: 'textbook', lessonId: unit.id, mode: 'flashcard', intent: 'studying', positions: { flashcard: { itemId: word.id, ordinal: 0, seed: 7, direction: 'vi-to-ko', filter: 'known' } } }
  assert.equal((await sourceApp.inject({ method: 'PUT', url: '/study/checkpoints', headers, payload: { draft, revision: 0, mutationId: randomUUID() } })).statusCode, 200)
  const before = await fingerprint(sourcePool)
  const sequenceBefore = (await sourcePool.query('SELECT last_value::text,is_called FROM study_activity_order_seq')).rows
  const directory = resolve(process.env.BACKUP_OUTPUT_DIR || '../../.local-backups')
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const file = resolve(directory, `rehearsal-${Date.now()}.dump`)
  const manifest = backupDatabase(source.databaseUrl, file)
  assert.equal(statSync(file).mode & 0o777, 0o600)
  await restoreDatabase(target.databaseUrl, file)
  assert.deepEqual(await fingerprint(targetPool), before)
  assert.deepEqual((await targetPool.query('SELECT last_value::text,is_called FROM study_activity_order_seq')).rows, sequenceBefore)
  assert.deepEqual(await runMigrations(targetPool), [])
  assert.equal((await restoredApp.inject({ method: 'GET', url: '/auth/me', headers })).json().user.id, uid)
  assert.equal((await restoredApp.inject({ method: 'POST', url: '/auth/login', payload: { email: 'backup-rehearsal@example.test', password: 'local-backup-password-123' } })).statusCode, 200)
  const checkpoint = (await restoredApp.inject({ method: 'GET', url: '/study/resume', headers })).json().checkpoint
  assert.equal(checkpoint.positions.flashcard.itemId, word.id)
  assert.equal(checkpoint.positions.flashcard.direction, 'vi-to-ko')
  const changed = (await restoredApp.inject({ method: 'PUT', url: '/study/checkpoints', headers, payload: { draft, revision: checkpoint.revision, mutationId: randomUUID() } })).json().checkpoint
  assert.ok(changed.activityOrder > checkpoint.activityOrder)
  await assert.rejects(restoreDatabase(target.databaseUrl, file), /empty database/)
  console.log(JSON.stringify({ status: 'restore-rehearsal-passed', source: 'isolated-local', target: 'separate-isolated-local', file, tables: before, sequencePreserved: true, loginAndSessionPreserved: true, checkpointWritable: true, nonEmptyRestoreRejected: true, manifest }, null, 2))
} finally {
  await sourceApp.close(); await restoredApp.close()
  await sourcePool.end(); await targetPool.end()
  await source.stop(); await target.stop()
}

import { describe, expect, it, vi } from 'vitest'
import { createSqliteProgressRepository, type SQLiteDatabaseLike, type SQLiteSessionLike } from '../src/progress'

function createFakeSqliteDatabase(options?: { failNextTransaction?: boolean }): {
  db: SQLiteDatabaseLike
  setFailNextTransaction: (value: boolean) => void
  rows: Map<string, string>
} {
  const rows = new Map<string, string>()
  let failNext = options?.failNextTransaction ?? false

  function makeSession(store: Map<string, string>): SQLiteSessionLike {
    return {
      async runAsync(source, ...params) {
        if (source.startsWith('INSERT OR IGNORE INTO lesson_completions')) {
          const [lessonId, completedAt] = params as [string, string]
          if (!store.has(lessonId)) {
            store.set(lessonId, completedAt)
          }
        }
        return {}
      },
      async getFirstAsync<T>(source: string, ...params: (string | number | null)[]) {
        if (source.includes('FROM lesson_completions WHERE lesson_id = ?')) {
          const [lessonId] = params as [string]
          const completedAt = store.get(lessonId)
          if (!completedAt) return null
          return { lesson_id: lessonId, completed_at: completedAt } as T
        }
        return null
      },
    }
  }

  const db: SQLiteDatabaseLike = {
    ...makeSession(rows),
    async execAsync() {},
    async getAllAsync<T>() {
      return [...rows.entries()]
        .map(([lesson_id, completed_at]) => ({ lesson_id, completed_at }))
        .sort((a, b) => a.completed_at.localeCompare(b.completed_at)) as T[]
    },
    async withExclusiveTransactionAsync(task) {
      const staged = new Map(rows)
      await task(makeSession(staged))
      if (failNext) {
        failNext = false
        throw new Error('SQLite disk I/O error')
      }
      rows.clear()
      for (const [k, v] of staged) rows.set(k, v)
    },
  }

  return {
    db,
    rows,
    setFailNextTransaction: (value) => {
      failNext = value
    },
  }
}

describe('Expo SQLite progress repository', () => {
  it('initializes table and preserves earliest completion across concurrent/repeat writes and reopens', async () => {
    const fake = createFakeSqliteDatabase()
    const execSpy = vi.spyOn(fake.db, 'execAsync')
    const repo = createSqliteProgressRepository(async () => fake.db)

    const [first, second] = await Promise.all([
      repo.markCompleted('hangeul-basic-vowels', '2026-11-29T01:00:00.000Z'),
      repo.markCompleted('hangeul-basic-vowels', '2026-11-29T02:00:00.000Z'),
    ])

    expect(execSpy).toHaveBeenCalledTimes(1)
    expect(first).toEqual({
      lessonId: 'hangeul-basic-vowels',
      completedAt: '2026-11-29T01:00:00.000Z',
    })
    expect(second).toEqual(first)

    // Reopen repository against the same persisted table
    const reopened = createSqliteProgressRepository(async () => fake.db)
    expect(await reopened.listCompleted()).toEqual([first])
  })

  it('rolls back on transaction error and allows retry without losing consistency', async () => {
    const fake = createFakeSqliteDatabase({ failNextTransaction: true })
    const repo = createSqliteProgressRepository(async () => fake.db)

    await expect(
      repo.markCompleted('hangeul-basic-vowels', '2026-11-29T01:00:00.000Z'),
    ).rejects.toThrow('SQLite disk I/O error')
    expect(await repo.listCompleted()).toEqual([])

    const retried = await repo.markCompleted('hangeul-basic-vowels', '2026-11-29T01:05:00.000Z')
    expect(retried).toEqual({
      lessonId: 'hangeul-basic-vowels',
      completedAt: '2026-11-29T01:05:00.000Z',
    })
    expect(await repo.listCompleted()).toEqual([retried])
  })
})

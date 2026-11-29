import type { LessonCompletion, ProgressRepository } from '@haru/learning'

type CompletionRow = {
  lesson_id: string
  completed_at: string
}

export type SQLiteSessionLike = {
  runAsync(source: string, ...params: (string | number | null)[]): Promise<unknown>
  getFirstAsync<T>(source: string, ...params: (string | number | null)[]): Promise<T | null>
}

export type SQLiteDatabaseLike = SQLiteSessionLike & {
  execAsync(source: string): Promise<void>
  getAllAsync<T>(source: string, ...params: (string | number | null)[]): Promise<T[]>
  withExclusiveTransactionAsync(task: (txn: SQLiteSessionLike) => Promise<void>): Promise<void>
}

export function createSqliteProgressRepository(
  openDb: () => Promise<SQLiteDatabaseLike>,
): ProgressRepository {
  let dbPromise: Promise<SQLiteDatabaseLike> | null = null
  let writeQueue: Promise<void> = Promise.resolve()

  async function ensureDb(): Promise<SQLiteDatabaseLike> {
    if (!dbPromise) {
      dbPromise = (async () => {
        const db = await openDb()
        await db.execAsync(
          'PRAGMA journal_mode = WAL;\n' +
          'CREATE TABLE IF NOT EXISTS lesson_completions (\n' +
          '  lesson_id TEXT PRIMARY KEY NOT NULL,\n' +
          '  completed_at TEXT NOT NULL\n' +
          ');',
        )
        return db
      })().catch((error) => {
        dbPromise = null
        throw error
      })
    }
    return dbPromise
  }

  return {
    async listCompleted(): Promise<readonly LessonCompletion[]> {
      const db = await ensureDb()
      const rows = await db.getAllAsync<CompletionRow>(
        'SELECT lesson_id, completed_at FROM lesson_completions ORDER BY completed_at ASC',
      )
      return rows.map((row) => ({
        lessonId: row.lesson_id,
        completedAt: row.completed_at,
      }))
    },

    markCompleted(
      lessonId: string,
      completedAt: string = new Date().toISOString(),
    ): Promise<LessonCompletion> {
      const run = async (): Promise<LessonCompletion> => {
        const db = await ensureDb()
        let saved: LessonCompletion | undefined

        await db.withExclusiveTransactionAsync(async (tx) => {
          await tx.runAsync(
            'INSERT OR IGNORE INTO lesson_completions (lesson_id, completed_at) VALUES (?, ?)',
            lessonId,
            completedAt,
          )
          const row = await tx.getFirstAsync<CompletionRow>(
            'SELECT lesson_id, completed_at FROM lesson_completions WHERE lesson_id = ?',
            lessonId,
          )
          if (!row) {
            throw new Error('Không xác nhận được tiến độ sau giao dịch SQLite.')
          }
          saved = { lessonId: row.lesson_id, completedAt: row.completed_at }
        })

        if (!saved) {
          throw new Error('Không lưu được tiến độ hoàn thành bài học.')
        }
        return saved
      }

      const task = writeQueue.then(run, run)
      writeQueue = task.then(() => undefined, () => undefined)
      return task
    },
  }
}

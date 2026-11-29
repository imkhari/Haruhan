import type { LessonCompletion, ProgressRepository } from '@haru/learning'

const DB_NAME = 'haru_learning'
const DB_VERSION = 1
const STORE_NAME = 'lesson_completions'

type StoredCompletion = {
  lessonId: string
  completedAt: string
}

function isStoredCompletion(value: unknown): value is StoredCompletion {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return typeof record.lessonId === 'string' && typeof record.completedAt === 'string'
}

export function createIndexedDbProgressRepository(
  factory: IDBFactory | undefined = globalThis.indexedDB,
  dbName: string = DB_NAME,
): ProgressRepository {
  let dbPromise: Promise<IDBDatabase> | null = null

  function openDb(): Promise<IDBDatabase> {
    if (!factory) {
      return Promise.reject(new Error('Trình duyệt không hỗ trợ lưu tiến độ ngoại tuyến (IndexedDB).'))
    }
    if (dbPromise) return dbPromise

    const pending: Promise<IDBDatabase> = new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open(dbName, DB_VERSION)

      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'lessonId' })
        }
      }

      request.onsuccess = () => {
        const db = request.result
        // A previously blocked open can succeed after its caller has already retried.
        if (dbPromise !== pending) {
          db.close()
          return
        }
        db.onversionchange = () => {
          db.close()
          if (dbPromise === pending) dbPromise = null
        }
        resolve(db)
      }

      request.onerror = () => {
        reject(request.error ?? new Error('Không mở được kho lưu trữ tiến độ.'))
      }

      request.onblocked = () => {
        reject(new Error('Kho lưu trữ tiến độ đang bị khóa bởi tab khác.'))
      }
    }).catch((error: unknown) => {
      if (dbPromise === pending) dbPromise = null
      throw error instanceof Error ? error : new Error('Không mở được kho lưu trữ tiến độ.')
    })

    dbPromise = pending
    return pending
  }

  return {
    async listCompleted(): Promise<readonly LessonCompletion[]> {
      const db = await openDb()
      return new Promise<readonly LessonCompletion[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly')
        const store = tx.objectStore(STORE_NAME)
        const request = store.getAll()
        let results: LessonCompletion[] = []

        request.onsuccess = () => {
          const rows = Array.isArray(request.result) ? request.result : []
          results = rows.filter(isStoredCompletion).map((row) => ({
            lessonId: row.lessonId,
            completedAt: row.completedAt,
          }))
        }

        request.onerror = () => {
          reject(request.error ?? new Error('Không đọc được tiến độ đã lưu.'))
        }

        tx.oncomplete = () => resolve(results)
        tx.onerror = () => reject(tx.error ?? new Error('Không đọc được tiến độ đã lưu.'))
        tx.onabort = () => reject(tx.error ?? new Error('Giao dịch đọc tiến độ đã bị hủy.'))
      })
    },

    async markCompleted(
      lessonId: string,
      completedAt: string = new Date().toISOString(),
    ): Promise<LessonCompletion> {
      const db = await openDb()
      return new Promise<LessonCompletion>((resolve, reject) => {
        let settled = false
        const fail = (error: unknown, fallback: string) => {
          if (settled) return
          settled = true
          if (error instanceof Error && error.message) {
            reject(error)
            return
          }
          reject(new Error(fallback))
        }

        const tx = db.transaction(STORE_NAME, 'readwrite')
        const store = tx.objectStore(STORE_NAME)
        const getRequest = store.get(lessonId)
        let saved: LessonCompletion | undefined

        getRequest.onsuccess = () => {
          try {
            const existing = getRequest.result
            if (isStoredCompletion(existing)) {
              saved = { lessonId: existing.lessonId, completedAt: existing.completedAt }
              return
            }
            const next: StoredCompletion = { lessonId, completedAt }
            saved = next
            const addRequest = store.add(next)
            addRequest.onerror = () => {
              fail(addRequest.error, 'Không lưu được tiến độ hoàn thành bài học.')
            }
          } catch (error) {
            fail(error, 'Không lưu được tiến độ hoàn thành bài học.')
          }
        }

        getRequest.onerror = () => {
          fail(getRequest.error, 'Không kiểm tra được tiến độ hiện tại.')
        }

        tx.oncomplete = () => {
          if (settled) return
          settled = true
          if (!saved) {
            reject(new Error('Không xác nhận được tiến độ sau giao dịch.'))
            return
          }
          resolve(saved)
        }
        tx.onerror = () => fail(tx.error, 'Không lưu được tiến độ hoàn thành bài học.')
        tx.onabort = () => fail(tx.error, 'Giao dịch lưu tiến độ đã bị hủy.')
      })
    },
  }
}

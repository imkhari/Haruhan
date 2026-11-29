import { IDBFactory } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import { createIndexedDbProgressRepository } from '../src/progress'

describe('IndexedDB progress repository', () => {
  it('persists completions across repository instances and keeps first completion on repeat/concurrent writes', async () => {
    const idb = new IDBFactory()
    const repo = createIndexedDbProgressRepository(idb, 'haru_test_db')

    const [first, second] = await Promise.all([
      repo.markCompleted('hangeul-basic-vowels', '2026-11-29T01:00:00.000Z'),
      repo.markCompleted('hangeul-basic-vowels', '2026-11-29T02:00:00.000Z'),
    ])

    expect(first).toEqual({
      lessonId: 'hangeul-basic-vowels',
      completedAt: '2026-11-29T01:00:00.000Z',
    })
    expect(second).toEqual(first)

    const duplicate = await repo.markCompleted('hangeul-basic-vowels', '2026-11-29T03:00:00.000Z')
    expect(duplicate).toEqual(first)

    // Simulate reload by constructing a new repository instance against the same IndexedDB factory
    const reopened = createIndexedDbProgressRepository(idb, 'haru_test_db')
    const listed = await reopened.listCompleted()
    expect(listed).toEqual([first])
  })

  it('reopens IndexedDB after a one-time synchronous open failure', async () => {
    const idb = new IDBFactory()
    const open = idb.open.bind(idb)
    let calls = 0
    idb.open = (name, version) => {
      if (++calls === 1) throw new DOMException('Temporary open failure', 'InvalidStateError')
      return open(name, version)
    }
    const repo = createIndexedDbProgressRepository(idb, 'haru_reopen_test')

    await expect(repo.listCompleted()).rejects.toThrow('Temporary open failure')
    const saved = await repo.markCompleted('hangeul-basic-vowels')
    expect(await repo.listCompleted()).toEqual([saved])
    expect(calls).toBe(2)
  })

  it('rejects cleanly when IndexedDB fails or is unavailable and supports subsequent retry', async () => {
    const unavailable = createIndexedDbProgressRepository(undefined, 'haru_missing')
    await expect(unavailable.listCompleted()).rejects.toThrow()
    await expect(unavailable.markCompleted('hangeul-basic-vowels')).rejects.toThrow()

    const idb = new IDBFactory()
    let failWrite = true
    const originalOpen = idb.open.bind(idb)
    const flakyFactory = new Proxy(idb, {
      get(target, prop, receiver) {
        if (prop === 'open') {
          return (name: string, version?: number) => {
            const req = originalOpen(name, version)
            const origOnSuccess = Object.getOwnPropertyDescriptor(req, 'onsuccess')
            void origOnSuccess
            req.addEventListener('success', () => {
              const db = req.result
              const origTx = db.transaction.bind(db)
              db.transaction = ((storeNames: string | Iterable<string>, mode?: IDBTransactionMode) => {
                const tx = origTx(storeNames, mode)
                if (mode === 'readwrite' && failWrite) {
                  const origObjectStore = tx.objectStore.bind(tx)
                  tx.objectStore = ((storeName: string) => {
                    const store = origObjectStore(storeName)
                    store.add = () => {
                      throw new Error('QuotaExceededError')
                    }
                    return store
                  }) as typeof tx.objectStore
                }
                return tx
              }) as typeof db.transaction
            })
            return req
          }
        }
        return Reflect.get(target, prop, receiver)
      },
    }) as IDBFactory

    const flakyRepo = createIndexedDbProgressRepository(flakyFactory, 'haru_flaky_db')
    await expect(
      flakyRepo.markCompleted('hangeul-basic-vowels', '2026-11-29T01:00:00.000Z'),
    ).rejects.toThrow('QuotaExceededError')
    expect(await flakyRepo.listCompleted()).toEqual([])

    failWrite = false
    const retried = await flakyRepo.markCompleted('hangeul-basic-vowels', '2026-11-29T01:05:00.000Z')
    expect(retried).toEqual({
      lessonId: 'hangeul-basic-vowels',
      completedAt: '2026-11-29T01:05:00.000Z',
    })
  })
})

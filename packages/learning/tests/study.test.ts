import { describe, expect, it } from 'vitest'
import {
  buildStudyDeck,
  createCheckpointWriter,
  restoreStudyPosition,
  nextTextbookUnit,
  resolveStudyResume,
  type StudyCheckpoint,
  type StudyDraft,
  type StudyRepository,
  type TextbookUnit,
  type TextbookVolume,
} from '../src/index'
const draft: StudyDraft = {
  schemaVersion: 1,
  module: 'textbook',
  lessonId: 'unit-one',
  mode: 'flashcard',
  intent: 'studying',
  positions: { flashcard: { itemId: 'word-one', ordinal: 0, seed: 3 } },
}
function saved(d: StudyDraft, revision = 1, mutationId = 'id'): StudyCheckpoint {
  return {
    ...d,
    revision,
    mutationId,
    updatedAt: '2026-12-03T00:00:00.000Z',
    activityOrder: revision,
  }
}
const tick = () => new Promise((r) => setTimeout(r, 0))
function repo(overrides: Partial<StudyRepository> = {}): StudyRepository {
  return {
    get: async () => null,
    latest: async () => null,
    list: async () => [],
    viewed: async () => [],
    markViewed: async () => [],
    save: async (d, r, id) => saved(d, r + 1, id),
    ...overrides,
  }
}
describe('study checkpoints', () => {
  it('restores by stable ID before ordinal, bounds stale positions, and handles empty content', () => {
    expect(restoreStudyPosition(['b', 'a'], { itemId: 'a', ordinal: 0 })).toEqual({
      index: 1,
      fallback: false,
    })
    expect(restoreStudyPosition(['b'], { itemId: 'removed', ordinal: 99 })).toEqual({
      index: 0,
      fallback: true,
    })
    expect(restoreStudyPosition([], draft.positions.flashcard)).toEqual({
      index: 0,
      fallback: true,
    })
  })
  it('coalesces pending positions and uses revisions sequentially, without changing completion data', async () => {
    let release!: () => void
    const calls: { draft: StudyDraft; revision: number }[] = []
    const writer = createCheckpointWriter(
      repo({
        save: async (d, r, id) => {
          calls.push({ draft: d, revision: r })
          if (calls.length === 1)
            await new Promise<void>((res) => {
              release = res
            })
          return saved(d, r + 1, id)
        },
      }),
      'textbook',
      'unit-one',
      () => `id-${calls.length}`,
    )
    await writer.load()
    writer.record(draft)
    writer.record({ ...draft, positions: { flashcard: { itemId: 'word-two', ordinal: 1 } } })
    writer.record({ ...draft, positions: { flashcard: { itemId: 'word-three', ordinal: 2 } } })
    release()
    await tick()
    await tick()
    expect(calls.map((c) => c.revision)).toEqual([0, 1])
    expect(writer.getSnapshot().saved?.positions.flashcard?.itemId).toBe('word-three')
  })
  it('does not retry a failed write until explicit reconciliation, preserves a committed response', async () => {
    let remote: StudyCheckpoint | null = null
    let writes = 0
    const writer = createCheckpointWriter(
      repo({
        get: async () => remote,
        save: async (d, r, id) => {
          writes++
          remote = saved(d, r + 1, id)
          throw new Error('lost response')
        },
      }),
      'textbook',
      'unit-one',
      () => 'mutation',
    )
    await writer.load()
    writer.record(draft)
    await tick()
    expect(writer.getSnapshot().status).toBe('error')
    expect(writes).toBe(1)
    await writer.retry()
    await tick()
    expect(writes).toBe(1)
    expect(writer.getSnapshot().pending).toBe(false)
  })
  it('requires choosing which position to keep on a revision conflict and ignores replies after disposal', async () => {
    let remote = saved(draft, 1, 'other')
    let writes = 0
    const writer = createCheckpointWriter(
      repo({
        get: async () => (writes ? remote : null),
        save: async () => {
          writes++
          throw { code: 'CHECKPOINT_CONFLICT' }
        },
      }),
      'textbook',
      'unit-one',
      () => 'mine',
    )
    await writer.load()
    writer.record(draft)
    await tick()
    await writer.retry()
    expect(writer.getSnapshot().status).toBe('conflict')
    expect(writes).toBe(1)
    await writer.reload()
    expect(writer.getSnapshot().saved).toEqual(remote)
    writer.dispose()
    remote = saved(draft, 2, 'later')
    await writer.reload()
    expect(writer.getSnapshot().saved?.revision).toBe(1)
  })
  it('restores the remote position after retrying a failed initial read', async () => {
    let reads = 0
    const remote = saved(draft)
    const writer = createCheckpointWriter(repo({ get: async () => {
      if (++reads === 1) throw new Error('offline')
      return remote
    }}), 'textbook', 'unit-one', () => 'mine')
    await writer.load()
    expect(writer.getSnapshot().restoreVersion).toBe(0)
    await writer.retry()
    expect(writer.getSnapshot()).toMatchObject({status: 'ready', saved: remote, restoreVersion: 1})
  })
  it('keeps filtered shuffled IDs stable and falls back to all for an empty filter', () => {
    const unit = {
      vocab: [
        { id: 'a', order: 1 },
        { id: 'b', order: 2 },
        { id: 'c', order: 3 },
      ],
    } as TextbookUnit
    expect(
      buildStudyDeck(unit, { b: 'known' }, { seed: 7, filter: 'known' }).deck.map((w) => w.id),
    ).toEqual(['b'])
    const empty = buildStudyDeck(unit, {}, { filter: 'known' })
    expect(empty.fallback).toBe(true)
    expect(empty.filter).toBe('all')
    expect(empty.deck).toHaveLength(3)
  })
  it('finds the next content in catalog order, skips upcoming/empty volumes, and never invents history', () => {
    const volumes = [
      { id: 'v1', number: 1, slug: 'one', status: 'active' },
      { id: 'v2', number: 2, slug: 'two', status: 'upcoming' },
      { id: 'v3', number: 3, slug: 'three', status: 'active' },
    ] as TextbookVolume[]
    const units = [
      { id: 'u1', volumeId: 'v1', order: 1, slug: 'a', titleVi: 'A' },
      { id: 'u2', volumeId: 'v1', order: 2, slug: 'b', titleVi: 'B' },
      { id: 'u3', volumeId: 'v3', order: 1, slug: 'c', titleVi: 'C' },
    ] as TextbookUnit[]
    expect(nextTextbookUnit(units, volumes, units[0])?.id).toBe('u2')
    expect(nextTextbookUnit(units, volumes, units[1])?.id).toBe('u3')
    expect(nextTextbookUnit(units, volumes, units[2])).toBeUndefined()
    expect(resolveStudyResume(null, [], units, volumes)).toBeUndefined()
    expect(
      resolveStudyResume(saved({ ...draft, lessonId: 'gone' }), [], units, volumes),
    ).toBeUndefined()
    expect(
      resolveStudyResume(
        saved({ ...draft, lessonId: 'u1', intent: 'completed' }),
        [],
        units,
        volumes,
      )?.lessonId,
    ).toBe('u2')
    expect(
      resolveStudyResume(
        saved({ ...draft, lessonId: 'u3', intent: 'completed' }),
        [],
        units,
        volumes,
      )?.reviewing,
    ).toBe(true)
  })
})

import { describe, expect, it, vi } from 'vitest'
import {
  createGetLearningPath,
  createLessonCatalog,
  createSubmitLessonQuiz,
  findFollowingLesson,
  groupHangeulItems,
  withPlayableQuiz,
  type HangeulLesson,
  type LessonCompletion,
  type ProgressRepository,
} from '../src/index'

const sampleLesson: HangeulLesson = {
  id: 'hangeul-basic-vowels',
  slug: 'nguyen-am-co-ban',
  schemaVersion: 1,
  contentVersion: 1,
  order: 1,
  status: 'published',
  titleVi: 'Nguyên âm cơ bản',
  objectiveVi: 'Nhận diện ㅏ, ㅓ, ㅗ và ㅜ.',
  review: { reviewer: 'Haru Reviewer', reviewedOn: '2026-11-29' },
  characters: [
    { id: 'a', glyph: 'ㅏ', kind: 'vowel', descriptionVi: 'Nét ngắn sang phải.' },
    { id: 'eo', glyph: 'ㅓ', kind: 'vowel', descriptionVi: 'Nét ngắn sang trái.' },
    { id: 'o', glyph: 'ㅗ', kind: 'vowel', descriptionVi: 'Nét ngắn lên trên.' },
    { id: 'u', glyph: 'ㅜ', kind: 'vowel', descriptionVi: 'Nét ngắn xuống dưới.' },
  ],
  questions: [
    {
      id: 'q1',
      promptVi: 'Ký tự nào có nét ngắn sang phải?',
      options: [{ id: 'opt-a', characterId: 'a' }, { id: 'opt-eo', characterId: 'eo' }],
      correctOptionId: 'opt-a',
      explanationVi: 'ㅏ có nét ngắn sang phải, còn ㅓ hướng sang trái.',
    },
    {
      id: 'q2',
      promptVi: 'Ký tự nào có nét ngắn xuống dưới?',
      options: [{ id: 'opt-o', characterId: 'o' }, { id: 'opt-u', characterId: 'u' }],
      correctOptionId: 'opt-u',
      explanationVi: 'ㅜ có nét ngắn xuống dưới, còn ㅗ hướng lên trên.',
    },
  ],
}

const secondLesson: HangeulLesson = {
  ...sampleLesson,
  id: 'hangeul-more-vowels',
  slug: 'nguyen-am-mo-rong',
  order: 2,
  titleVi: 'Nguyên âm mở rộng',
}

const thirdLesson: HangeulLesson = {
  ...sampleLesson,
  id: 'hangeul-basic-consonants',
  slug: 'phu-am-co-ban',
  order: 3,
  titleVi: 'Phụ âm cơ bản',
}

function createMemoryRepository(initial: LessonCompletion[] = []): ProgressRepository {
  const store = new Map<string, LessonCompletion>(initial.map((item) => [item.lessonId, item]))
  return {
    listCompleted: async () => [...store.values()],
    markCompleted: async (lessonId, completedAt = '2026-11-29T00:00:00.000Z') => {
      const existing = store.get(lessonId)
      if (existing) return existing
      const created = { lessonId, completedAt }
      store.set(lessonId, created)
      return created
    },
  }
}

describe('Quiz submission and learning path progress', () => {
  it('blocks grading until every question has a valid selected option', async () => {
    const repo = createMemoryRepository()
    const markSpy = vi.spyOn(repo, 'markCompleted')
    const submitQuiz = createSubmitLessonQuiz(repo)

    const partial = await submitQuiz.execute(sampleLesson, { q1: 'opt-a' })
    expect(partial).toEqual({ status: 'incomplete', missingQuestionIds: ['q2'] })

    const invalidOption = await submitQuiz.execute(sampleLesson, { q1: 'opt-a', q2: 'unknown' })
    expect(invalidOption).toEqual({ status: 'incomplete', missingQuestionIds: ['q2'] })
    expect(markSpy).not.toHaveBeenCalled()
  })

  it('returns Vietnamese feedback and explanations without saving when any answer is wrong', async () => {
    const repo = createMemoryRepository()
    const markSpy = vi.spyOn(repo, 'markCompleted')
    const submitQuiz = createSubmitLessonQuiz(repo)

    const result = await submitQuiz.execute(sampleLesson, { q1: 'opt-eo', q2: 'opt-u' })
    expect(result.status).toBe('graded')
    if (result.status !== 'graded') return

    expect(result.passed).toBe(false)
    expect(result.saveStatus).toBe('not_required')
    expect(result.correctCount).toBe(1)
    expect(result.totalCount).toBe(2)
    expect(result.feedback[0]).toMatchObject({
      questionId: 'q1',
      selectedGlyph: 'ㅓ',
      correctGlyph: 'ㅏ',
      isCorrect: false,
      explanationVi: 'ㅏ có nét ngắn sang phải, còn ㅓ hướng sang trái.',
    })
    expect(result.feedback[1].isCorrect).toBe(true)
    expect(markSpy).not.toHaveBeenCalled()
  })

  it('saves completion on full pass and keeps total unchanged on repeat submission', async () => {
    let tick = 1
    const repo = createMemoryRepository()
    const catalog = createLessonCatalog([sampleLesson, secondLesson])
    const submitQuiz = createSubmitLessonQuiz(repo, () => `2026-11-29T00:00:0${tick++}.000Z`)
    const getPath = createGetLearningPath(catalog, repo)

    const first = await submitQuiz.execute(sampleLesson, { q1: 'opt-a', q2: 'opt-u' })
    expect(first).toMatchObject({
      status: 'graded',
      passed: true,
      saveStatus: 'saved',
      completion: {
        lessonId: sampleLesson.id,
        completedAt: '2026-11-29T00:00:01.000Z',
      },
    })

    const repeat = await submitQuiz.execute(sampleLesson, { q1: 'opt-a', q2: 'opt-u' })
    expect(repeat).toMatchObject({
      status: 'graded',
      passed: true,
      saveStatus: 'saved',
      completion: {
        lessonId: sampleLesson.id,
        completedAt: '2026-11-29T00:00:01.000Z',
      },
    })

    const path = await getPath.execute()
    expect(path.completedCount).toBe(1)
    expect(path.totalCount).toBe(2)
    expect(path.nextLesson?.id).toBe(secondLesson.id)
  })

  it('preserves quiz feedback when saving fails and supports retrySave', async () => {
    let shouldFail = true
    const memory = createMemoryRepository()
    const repo: ProgressRepository = {
      listCompleted: () => memory.listCompleted(),
      markCompleted: async (lessonId, completedAt) => {
        if (shouldFail) throw new Error('Disk full')
        return memory.markCompleted(lessonId, completedAt)
      },
    }
    const submitQuiz = createSubmitLessonQuiz(repo, () => '2026-11-29T00:00:10.000Z')

    const failed = await submitQuiz.execute(sampleLesson, { q1: 'opt-a', q2: 'opt-u' })
    expect(failed).toMatchObject({
      status: 'graded',
      passed: true,
      correctCount: 2,
      totalCount: 2,
      saveStatus: 'error',
      errorMessage: 'Disk full',
    })
    if (failed.status !== 'graded') return
    expect(failed.feedback).toHaveLength(2)

    shouldFail = false
    const retried = await submitQuiz.retrySave(sampleLesson.id)
    expect(retried).toEqual({
      ok: true,
      completion: { lessonId: sampleLesson.id, completedAt: '2026-11-29T00:00:10.000Z' },
    })
  })

  it('reconciles a committed completion before retrying an uncertain save', async () => {
    const completion = { lessonId: sampleLesson.id, completedAt: '2026-11-29T00:00:10.000Z' }
    let writes = 0
    const submitQuiz = createSubmitLessonQuiz({
      listCompleted: async () => [completion],
      markCompleted: async () => { writes++; return completion },
    })
    expect(await submitQuiz.retrySave(sampleLesson.id)).toEqual({ ok: true, completion })
    expect(writes).toBe(0)
  })

  it('groups legacy and new lessons and distinguishes positional next from unfinished next', async () => {
    const second = { ...secondLesson, groupId: 'extended-vowels' }
    const catalog = createLessonCatalog([second, sampleLesson])
    const repository = createMemoryRepository([{ lessonId: second.id, completedAt: '2026-11-29T00:00:00.000Z' }])
    const path = await createGetLearningPath(catalog, repository).execute()
    const grouped = groupHangeulItems([
      { id: 'extended-vowels', titleVi: 'Mở rộng', order: 2 },
      { id: 'basic-vowels', titleVi: 'Cơ bản', order: 1 },
    ], path.items)
    expect(grouped.map((group) => group.items[0].lesson.id)).toEqual([sampleLesson.id, second.id])
    expect(path.nextLesson?.id).toBe(sampleLesson.id)
    expect(findFollowingLesson(catalog.list(), sampleLesson.id)?.id).toBe(second.id)
    expect(findFollowingLesson(catalog.list(), second.id)).toBeUndefined()
    expect(findFollowingLesson(catalog.list(), 'unknown')).toBeUndefined()
  })

  it('grades the same available questions that the learner sees', async () => {
    const [first] = sampleLesson.questions
    const listening: HangeulLesson['questions'][number] = {
      ...first, id: 'hear-a', kind: 'listening', audioCharacterId: 'a',
    }
    const lesson = {
      ...sampleLesson,
      questions: [...sampleLesson.questions, listening],
      characters: sampleLesson.characters.map((character) => character.id === 'a'
        ? { ...character, audio: { src: 'sound.mp3', creditId: 'recording' } }
        : character),
    }
    const submit = createSubmitLessonQuiz(createMemoryRepository())
    const answers = { q1: 'opt-a', q2: 'opt-u' }
    expect(await submit.execute(withPlayableQuiz(lesson, () => false), answers))
      .toMatchObject({ passed: true, totalCount: 2 })
    expect(await submit.execute(withPlayableQuiz(lesson, () => true), answers))
      .toEqual({ status: 'incomplete', missingQuestionIds: ['hear-a'] })
  })

  it('handles empty catalogs, removed lessons, and next-lesson ordering accurately', async () => {
    const repo = createMemoryRepository([
      { lessonId: 'removed-lesson', completedAt: '2026-11-28T00:00:00.000Z' },
      { lessonId: secondLesson.id, completedAt: '2026-11-29T00:00:00.000Z' },
    ])

    const emptyPath = await createGetLearningPath(createLessonCatalog([]), repo).execute()
    expect(emptyPath).toEqual({
      items: [],
      totalCount: 0,
      completedCount: 0,
      nextLesson: undefined,
      isCompletedAll: false,
    })

    const activeCatalog = createLessonCatalog([thirdLesson, sampleLesson, secondLesson])
    const activePath = await createGetLearningPath(activeCatalog, repo).execute()
    expect(activePath.totalCount).toBe(3)
    expect(activePath.completedCount).toBe(1)
    expect(activePath.nextLesson?.id).toBe(sampleLesson.id)
    expect(activePath.isCompletedAll).toBe(false)
    expect(activePath.items.map((item) => ({
      id: item.lesson.id,
      completed: item.completed,
      isNext: item.isNext,
    }))).toEqual([
      { id: sampleLesson.id, completed: false, isNext: true },
      { id: secondLesson.id, completed: true, isNext: false },
      { id: thirdLesson.id, completed: false, isNext: false },
    ])

    await repo.markCompleted(sampleLesson.id)
    await repo.markCompleted(thirdLesson.id)
    const finishedPath = await createGetLearningPath(activeCatalog, repo).execute()
    expect(finishedPath.completedCount).toBe(3)
    expect(finishedPath.nextLesson).toBeUndefined()
    expect(finishedPath.isCompletedAll).toBe(true)
  })
})

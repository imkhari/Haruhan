import type { HangeulLesson } from '../domain/hangeul'

export type LessonCatalog = {
  list(): readonly HangeulLesson[]
  findBySlug(slug: string): HangeulLesson | undefined
}

export function createLessonCatalog(lessons: readonly HangeulLesson[]): LessonCatalog {
  const path = [...lessons].sort((left, right) => left.order - right.order)
  const bySlug = new Map(path.map((lesson) => [lesson.slug, lesson]))

  return {
    list: (): readonly HangeulLesson[] => path,
    findBySlug: (slug: string): HangeulLesson | undefined => bySlug.get(slug),
  }
}

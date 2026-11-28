import type { HangeulLesson } from '../domain/hangeul'

export function createLessonCatalog(lessons: readonly HangeulLesson[]) {
  const path = [...lessons].sort((left, right) => left.order - right.order)
  const bySlug = new Map(path.map((lesson) => [lesson.slug, lesson]))

  return {
    list: (): readonly HangeulLesson[] => path,
    findBySlug: (slug: string): HangeulLesson | undefined => bySlug.get(slug),
  }
}

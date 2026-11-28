import { audioSources, credits, lessons } from '@haru/content'
import { createLessonCatalog } from '@haru/learning'

export const lessonCatalog = createLessonCatalog(lessons)

export function findAudio(source: string, creditId: string) {
  const uri = audioSources[source]
  const credit = credits.find((entry) => entry.id === creditId)
  return typeof uri === 'string' && credit ? { uri, credit } : undefined
}

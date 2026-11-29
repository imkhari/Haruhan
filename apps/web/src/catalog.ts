import { audioSources, credits, lessons } from '@haru/content'
import {
  createLessonCatalog,
} from '@haru/learning'
import { createIndexedDbProgressRepository } from './progress'

export const lessonCatalog = createLessonCatalog(lessons)
export const progressRepository = createIndexedDbProgressRepository()

export function findAudio(source: string, creditId: string) {
  const uri = audioSources[source]
  const credit = credits.find((entry) => entry.id === creditId)
  return typeof uri === 'string' && credit ? { uri, credit } : undefined
}

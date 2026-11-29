import { audioSources, credits, lessons } from '@haru/content'
import {
  createLessonCatalog,
} from '@haru/learning'
import { createExpoSqliteProgressRepository } from './sqlite-progress'

export const lessonCatalog = createLessonCatalog(lessons)
export const progressRepository = createExpoSqliteProgressRepository()

export function findAudio(source: string, creditId: string) {
  const asset = audioSources[source]
  const credit = credits.find((entry) => entry.id === creditId)
  return typeof asset === 'number' && credit ? { asset, credit } : undefined
}

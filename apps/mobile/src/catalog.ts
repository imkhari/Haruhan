import { audioSources, credits, groups, lessons } from '@haru/content'
import { createLessonCatalog, getAlphabetGroups, withPlayableQuiz } from '@haru/learning'

export const lessonCatalog = createLessonCatalog(lessons.map((lesson) => withPlayableQuiz(lesson, (audio) => {
  const source = findAudio(audio.src, audio.creditId)
  return source !== undefined && !source.credit.testOnly
})))

export const lessonGroups = groups
export const alphabetGroups = getAlphabetGroups(groups, lessonCatalog.list())

export function findAudio(source: string, creditId: string) {
  const asset = audioSources[source]
  const credit = credits.find((entry) => entry.id === creditId)
  return typeof asset === 'number' && credit ? { asset, credit } : undefined
}

import { introductoryHangeul } from '../domain/hangeul'

export function getLessonPreview(slug: string) {
  return slug === introductoryHangeul.slug ? introductoryHangeul : undefined
}

import type { AudioCredit, HangeulGroup, HangeulLesson } from '@haru/learning'

export const groups: readonly HangeulGroup[]
export const lessons: readonly HangeulLesson[]
export const credits: readonly AudioCredit[]
export const audioSources: Readonly<Partial<Record<string, string | number>>>

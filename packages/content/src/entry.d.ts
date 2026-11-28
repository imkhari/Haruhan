import type { AudioCredit, HangeulLesson } from '@haru/learning'

export const lessons: readonly HangeulLesson[]
export const credits: readonly AudioCredit[]
export const audioSources: Readonly<Partial<Record<string, string | number>>>

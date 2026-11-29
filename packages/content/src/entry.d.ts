import type {
  AudioCredit,
  HangeulGroup,
  HangeulLesson,
  TextbookUnit,
  TextbookVolume,
  VocabItem,
  VocabTopic,
} from '@haru/learning'

export const groups: readonly HangeulGroup[]
export const lessons: readonly HangeulLesson[]
export const credits: readonly AudioCredit[]
export const vocabTopics: readonly VocabTopic[]
export const vocabItems: readonly VocabItem[]
export const textbookVolumes: readonly TextbookVolume[]
export const textbookUnits: readonly TextbookUnit[]
export const audioSources: Readonly<Partial<Record<string, string | number>>>

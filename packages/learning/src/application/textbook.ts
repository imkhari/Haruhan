import {
  computeTextbookVolumeSummary,
  type TextbookUnit,
  type TextbookVocabStateEntry,
  type TextbookVocabStatus,
  type TextbookVolume,
  type TextbookVolumeSummary,
  type UnitProgressEntry,
} from '../domain/textbook'

export interface TextbookRepository {
  listCompletedUnits(): Promise<readonly UnitProgressEntry[]>
  markUnitCompleted(unitId: string): Promise<UnitProgressEntry>
  listVocabStates(): Promise<readonly TextbookVocabStateEntry[]>
  setVocabState(vocabId: string, status: TextbookVocabStatus): Promise<TextbookVocabStateEntry>
  queueUnitForReview(unitId: string): Promise<{ readonly queuedCount: number }>
}

export interface TextbookUnitDetailResult {
  readonly unit: TextbookUnit
  readonly completed: boolean
  readonly completedAt?: string
  readonly vocabStatesById: Readonly<Record<string, TextbookVocabStatus>>
}

export function createGetTextbookOverview(
  volumes: readonly TextbookVolume[],
  units: readonly TextbookUnit[],
  repository: TextbookRepository,
) {
  return {
    async execute(): Promise<readonly TextbookVolumeSummary[]> {
      const [completions, vocabStates] = await Promise.all([
        repository.listCompletedUnits(),
        repository.listVocabStates(),
      ])

      return [...volumes]
        .sort((left, right) => left.number - right.number)
        .map((volume) => computeTextbookVolumeSummary(volume, units, completions, vocabStates))
    },
  }
}

export function createGetTextbookUnitDetail(
  units: readonly TextbookUnit[],
  repository: TextbookRepository,
) {
  return {
    async execute(unitId: string): Promise<TextbookUnitDetailResult | undefined> {
      const unit = units.find((entry) => entry.id === unitId)
      if (!unit) return undefined

      const [completions, vocabStates] = await Promise.all([
        repository.listCompletedUnits(),
        repository.listVocabStates(),
      ])

      const completion = completions.find((entry) => entry.unitId === unit.id)
      const vocabStatesById: Record<string, TextbookVocabStatus> = {}
      for (const entry of vocabStates) {
        if (entry.unitId === unit.id) {
          vocabStatesById[entry.vocabId] = entry.status
        }
      }

      return {
        unit,
        completed: Boolean(completion),
        completedAt: completion?.completedAt,
        vocabStatesById,
      }
    },
  }
}

export function createSaveUnitVocabState(repository: TextbookRepository) {
  return {
    async execute(vocabId: string, status: TextbookVocabStatus): Promise<TextbookVocabStateEntry> {
      return repository.setVocabState(vocabId, status)
    },
  }
}

export function createCompleteTextbookUnit(repository: TextbookRepository) {
  return {
    async execute(unitId: string): Promise<UnitProgressEntry> {
      return repository.markUnitCompleted(unitId)
    },
  }
}

export function createQueueUnitForReview(repository: TextbookRepository) {
  return {
    async execute(unitId: string): Promise<{ readonly queuedCount: number }> {
      return repository.queueUnitForReview(unitId)
    },
  }
}

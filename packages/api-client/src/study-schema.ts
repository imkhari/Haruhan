import { z } from 'zod'
const position = z
  .object({
    itemId: z.string().min(1).max(150),
    ordinal: z.number().int().min(0).max(10000),
    filter: z.enum(['all', 'known', 'unknown']).optional(),
    seed: z.number().int().min(0).max(4294967295).optional(),
    direction: z.enum(['ko-to-vi', 'vi-to-ko']).optional(),
  })
  .strict()
export const checkpointSchema = z
  .object({
    schemaVersion: z.literal(1),
    module: z.enum(['hangeul', 'textbook']),
    lessonId: z.string().min(1).max(150),
    mode: z.enum([
      'characters',
      'hangeulQuiz',
      'flashcard',
      'grammar',
      'quiz',
      'typing',
      'listening',
    ]),
    intent: z.enum(['studying', 'completed']),
    positions: z
      .object({
        characters: position.optional(),
        hangeulQuiz: position.optional(),
        flashcard: position.optional(),
        grammar: position.optional(),
        quiz: position.optional(),
        typing: position.optional(),
        listening: position.optional(),
      })
      .strict(),
    revision: z.number().int().positive(),
    updatedAt: z.iso.datetime(),
    activityOrder: z.number().int().positive(),
    mutationId: z.uuid(),
  })
  .strict()
export const checkpointResponse = z.object({ checkpoint: checkpointSchema.nullable() }).strict()
export const checkpointsResponse = z
  .object({ checkpoints: z.array(checkpointSchema).max(256) })
  .strict()
export const viewedResponse = z
  .object({ viewed: z.array(z.string().min(1).max(150)).max(1000) })
  .strict()

import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .min(3, 'Email không hợp lệ.')
  .max(254, 'Email quá dài.')
  .email('Email không đúng định dạng.')
  .transform((value) => value.toLowerCase())

export const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .max(128, 'Mật khẩu tối đa 128 ký tự.')

export const authCredentialsSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

export const slugIdSchema = z
  .string()
  .trim()
  .min(1, 'Mã mục không hợp lệ.')
  .max(100, 'Mã mục quá dài.')
  .regex(/^[a-z0-9-]+$/, 'Mã mục chỉ gồm chữ thường, số và dấu gạch ngang.')

export const lessonIdSchema = slugIdSchema

export const completeLessonBodySchema = z
  .object({
    completedAt: z.string().datetime({ offset: true }).optional(),
  })
  .optional()

export const preferencesBodySchema = z.object({
  showRomanization: z.boolean(),
  audioSpeed: z.union([z.literal(0.8), z.literal(1), z.literal(1.25)]),
  textScale: z.enum(['default', 'large']),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  accentColor: z.enum(['cyan', 'blue', 'green', 'purple', 'pink', 'orange', 'red']).optional(),
  interfaceFont: z.enum(['noto', 'itim', 'baloo']).optional(),
})

export const submitReviewBodySchema = z.object({
  itemType: z.enum(['lesson', 'vocab', 'textbook_vocab']),
  itemId: slugIdSchema,
  isCorrect: z.boolean(),
})

export const textbookVocabStateBodySchema = z.object({
  status: z.enum(['known', 'unknown']),
})

export const changePasswordSchema = z.object({
  currentPassword: passwordSchema,
  newPassword: passwordSchema,
}).refine((value) => value.currentPassword !== value.newPassword, {
  message: 'Mật khẩu mới cần khác mật khẩu hiện tại.',
})

export const deleteAccountSchema = z.object({ password: passwordSchema, confirmation: z.literal('XÓA') })

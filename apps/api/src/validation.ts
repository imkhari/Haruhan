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

export const lessonIdSchema = z
  .string()
  .trim()
  .min(1, 'Mã bài học không hợp lệ.')
  .max(100, 'Mã bài học quá dài.')
  .regex(/^[a-z0-9-]+$/, 'Mã bài học chỉ gồm chữ thường, số và dấu gạch ngang.')

export const completeLessonBodySchema = z
  .object({
    completedAt: z.string().datetime({ offset: true }).optional(),
  })
  .optional()

export const preferencesBodySchema = z.object({
  showRomanization: z.boolean(),
  audioSpeed: z.union([z.literal(0.8), z.literal(1), z.literal(1.25)]),
  textScale: z.enum(['default', 'large']),
})

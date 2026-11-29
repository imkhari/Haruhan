import type { LessonCompletion, ProgressRepository } from '@haru/learning'
import type { AuthClient } from './client'

type RemoteCompletion = { lesson_id: string; completed_at: string }

const pageSize = 500

function toCompletion(row: RemoteCompletion): LessonCompletion {
  return { lessonId: row.lesson_id, completedAt: row.completed_at }
}

export function createAccountProgressRepository(client: AuthClient, userId: string) {
  async function merge(completions: readonly LessonCompletion[]): Promise<LessonCompletion[]> {
    if (completions.length === 0) return []
    const { data, error } = await client.rpc('merge_lesson_progress', {
      p_user_id: userId,
      p_completions: completions.map(({ lessonId, completedAt }) => ({
        lesson_id: lessonId,
        completed_at: completedAt,
      })),
    })
    if (error || !data) throw new Error('Không đồng bộ được tiến độ. Vui lòng thử lại.')
    return (data as RemoteCompletion[]).map(toCompletion)
  }

  return {
    async listCompleted() {
      const completions: LessonCompletion[] = []
      for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await client.from('lesson_progress')
          .select('lesson_id,completed_at')
          .eq('user_id', userId)
          .order('lesson_id')
          .range(offset, offset + pageSize - 1)
        if (error || !data) throw new Error('Không đọc được tiến độ tài khoản. Vui lòng thử lại.')
        completions.push(...data.map(toCompletion))
        if (data.length < pageSize) return completions
      }
    },
    async markCompleted(lessonId: string, completedAt = new Date().toISOString()) {
      const [completion] = await merge([{ lessonId, completedAt }])
      if (!completion) throw new Error('Chưa xác nhận được tiến độ trên tài khoản.')
      return completion
    },
    merge,
  } satisfies ProgressRepository & { merge: typeof merge }
}

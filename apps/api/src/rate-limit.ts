export interface RateLimiterOptions {
  readonly maxRequests: number
  readonly windowMs: number
  readonly now?: () => number
}

export interface RateLimitResult {
  readonly allowed: boolean
  readonly retryAfterSeconds: number
}

export function createSlidingWindowRateLimiter(options: RateLimiterOptions) {
  const { maxRequests, windowMs } = options
  const now = options.now ?? (() => Date.now())
  const hitsByKey = new Map<string, number[]>()

  return {
    consume(key: string): RateLimitResult {
      const currentMs = now()
      const cutoff = currentMs - windowMs
      const recent = (hitsByKey.get(key) ?? []).filter((timestamp) => timestamp > cutoff)

      if (recent.length >= maxRequests) {
        hitsByKey.set(key, recent)
        const oldestMs = recent[0] ?? currentMs
        const retryAfterMs = Math.max(1000, oldestMs + windowMs - currentMs)
        return {
          allowed: false,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        }
      }

      recent.push(currentMs)
      hitsByKey.set(key, recent)
      if (hitsByKey.size > 5000) {
        for (const [entryKey, timestamps] of hitsByKey.entries()) {
          const active = timestamps.filter((timestamp) => timestamp > cutoff)
          if (active.length === 0) hitsByKey.delete(entryKey)
        }
      }

      return { allowed: true, retryAfterSeconds: 0 }
    },
  }
}

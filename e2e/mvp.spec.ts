import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 780 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
] as const

async function readStoredCompletions(page: Page): Promise<{ lessonId: string; completedAt: string }[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('haru_learning', 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('lesson_completions')) {
          req.result.createObjectStore('lesson_completions', { keyPath: 'lessonId' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    return new Promise((resolve, reject) => {
      const tx = db.transaction('lesson_completions', 'readonly')
      const req = tx.objectStore('lesson_completions').getAll()
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  })
}

async function installProgressReadGate(page: Page) {
  await page.addInitScript(() => {
    const descriptor = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete')!
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
      ...descriptor,
      set(this: IDBTransaction, callback: ((event: Event) => void) | null) {
        if (this.mode !== 'readonly' || !callback || document.documentElement.dataset.holdProgressRead !== 'true') {
          descriptor.set!.call(this, callback)
          return
        }
        descriptor.set!.call(this, (event: Event) => {
          document.documentElement.dataset.progressReadPending = 'true'
          window.addEventListener('haru-release-progress-read', () => callback.call(this, event), { once: true })
        })
      },
    })
  })
}

async function holdProgressRead(page: Page) {
  await page.evaluate(() => { document.documentElement.dataset.holdProgressRead = 'true' })
}

async function releaseProgressRead(page: Page) {
  await page.evaluate(() => {
    delete document.documentElement.dataset.holdProgressRead
    delete document.documentElement.dataset.progressReadPending
    window.dispatchEvent(new Event('haru-release-progress-read'))
  })
}

test.describe('Haru MVP learning and quiz flow (preview catalog)', () => {
  test('completes full flow: home -> lesson -> quiz validation -> fail/retry -> pass -> reload -> repeat submit', async ({ page }) => {
    const consoleErrors: string[] = []
    page.on('pageerror', (err) => consoleErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto('/')

    await expect(page.getByText('0/1 bài đã hoàn thành')).toBeVisible()
    const startLink = page.getByRole('link', { name: 'Bắt đầu học' })
    await expect(startLink).toBeVisible()
    await startLink.click()

    await expect(page).toHaveURL('/learn/hangeul/nguyen-am-co-ban')
    await expect(page.getByRole('heading', { level: 1, name: 'Nguyên âm cơ bản' })).toBeVisible()

    // Inspect character detail & missing audio fallback (MVP-02)
    await page.getByRole('button', { name: 'ㅗ' }).click()
    await expect(page.getByText('Chưa có bản ghi phát âm cho ký tự này.')).toBeVisible()
    await page.getByRole('button', { name: 'ㅏ' }).click()
    await expect(page.getByRole('button', { name: 'Nghe phát âm cho ㅏ' })).toBeVisible()

    // Submit empty quiz -> blocked with Vietnamese error & focus on first missing option (MVP-03)
    await page.getByRole('button', { name: 'Nộp bài' }).click()
    await expect(page.getByRole('alert')).toContainText('Vui lòng chọn đáp án cho tất cả câu hỏi trước khi nộp.')
    await expect(page.getByText('⚠ Vui lòng chọn một ký tự cho câu này.')).toHaveCount(2)
    const focusedValue = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.value)
    expect(focusedValue).toBe('option-a')

    // Answer 1 wrong, 1 right -> shows Vietnamese explanation and retry without completing
    const groups = page.locator('fieldset.quiz-question')
    await groups.nth(0).locator('input[value="option-eo"]').check()
    await groups.nth(1).locator('input[value="option-u"]').check()
    await page.getByRole('button', { name: 'Nộp bài' }).click()

    await expect(page.getByRole('status').filter({ hasText: 'Bạn trả lời đúng 1/2 câu' })).toBeVisible()
    await expect(page.getByText('✕ Chưa đúng (Bạn chọn ㅓ, đáp án là ㅏ)')).toBeVisible()
    await expect(page.getByText('✓ Đúng (ㅜ)')).toBeVisible()
    await expect(page.getByText('Nét ngắn của ㅏ hướng sang phải, còn của ㅓ hướng sang trái.')).toBeVisible()

    // Retry and pass 2/2
    await page.getByRole('button', { name: 'Làm lại quiz' }).click()
    await groups.nth(0).locator('input[value="option-a"]').check()
    await groups.nth(1).locator('input[value="option-u"]').check()
    await page.getByRole('button', { name: 'Nộp bài' }).click()

    await expect(page.getByRole('status').filter({ hasText: 'Hoàn thành bài học (2/2 câu đúng)' })).toBeVisible()
    const firstSaved = await readStoredCompletions(page)
    expect(firstSaved).toHaveLength(1)
    expect(firstSaved[0].lessonId).toBe('hangeul-basic-vowels')

    // Reload and verify persistence on Home & Learning Path (MVP-04)
    await page.goto('/')
    await page.reload()
    await expect(page.getByText('1/1 bài đã hoàn thành')).toBeVisible()
    await expect(page.getByText('✓ Đã hoàn thành')).toBeVisible()

    await page.getByRole('link', { name: 'Xem lộ trình' }).click()
    await expect(page).toHaveURL('/learn')
    await expect(page.getByText('1/1 bài đã hoàn thành')).toBeVisible()
    await expect(page.getByText('✓ Đã hoàn thành')).toBeVisible()

    // Re-open and submit again -> keeps total 1/1 and original completedAt
    await page.getByRole('link', { name: /Nguyên âm cơ bản/ }).click()
    await expect(page.getByText('✓ Đã hoàn thành bài học')).toBeVisible()
    await groups.nth(0).locator('input[value="option-a"]').check()
    await groups.nth(1).locator('input[value="option-u"]').check()
    await page.getByRole('button', { name: 'Nộp bài' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Hoàn thành bài học (2/2 câu đúng)' })).toBeVisible()

    const afterRepeat = await readStoredCompletions(page)
    expect(afterRepeat).toEqual(firstSaved)
    expect(consoleErrors).toEqual([])
  })

  test('locks the submitted answers until the progress update finishes', async ({ page }) => {
    await installProgressReadGate(page)
    await page.goto('/')
    await page.getByRole('link', { name: 'Bắt đầu học' }).click()
    await page.locator('input[value="option-a"]').check()
    await page.locator('input[value="option-u"]').check()

    await holdProgressRead(page)
    await page.getByRole('button', { name: 'Nộp bài' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-progress-read-pending', 'true')
    await expect(page.locator('input[value="option-eo"]')).toBeDisabled()
    await expect(page.locator('input[value="option-o"]')).toBeDisabled()

    await releaseProgressRead(page)
    await expect(page.getByRole('status').filter({ hasText: 'Hoàn thành bài học (2/2 câu đúng)' })).toBeVisible()
    await expect(page.locator('input[value="option-a"]')).toBeChecked()
  })

  test('preserves quiz feedback and blocks restart during retry save', async ({ page }) => {
    await installProgressReadGate(page)
    await page.addInitScript(() => {
      const flagKey = '__haru_fail_once_done'
      const originalAdd = IDBObjectStore.prototype.add
      IDBObjectStore.prototype.add = function patchedAdd(value, key) {
        if (!sessionStorage.getItem(flagKey)) {
          sessionStorage.setItem(flagKey, '1')
          throw new Error('QuotaExceededError simulated')
        }
        return originalAdd.call(this, value, key)
      }
    })

    await page.goto('/learn/hangeul/nguyen-am-co-ban')
    const groups = page.locator('fieldset.quiz-question')
    await groups.nth(0).locator('input[value="option-a"]').check()
    await groups.nth(1).locator('input[value="option-u"]').check()
    await page.getByRole('button', { name: 'Nộp bài' }).click()

    await expect(page.getByRole('alert')).toContainText('chưa lưu được tiến độ')
    await expect(page.getByRole('alert')).toContainText('QuotaExceededError simulated')
    // Feedback stays intact while save failed
    await expect(page.getByText('✓ Đúng (ㅏ)')).toBeVisible()
    await expect(page.getByText('✓ Đúng (ㅜ)')).toBeVisible()
    expect(await readStoredCompletions(page)).toEqual([])

    // A pending retry cannot overwrite a newly restarted quiz.
    await holdProgressRead(page)
    await page.getByRole('button', { name: 'Thử lưu lại' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-progress-read-pending', 'true')
    await expect(page.getByRole('button', { name: 'Làm lại quiz' })).toBeDisabled()
    await expect(page.getByText('✓ Đúng (ㅏ)')).toBeVisible()
    await releaseProgressRead(page)
    await expect(page.getByRole('status').filter({ hasText: 'Tiến độ đã được lưu.' })).toBeVisible()

    await page.reload()
    await expect(page.getByText('✓ Đã hoàn thành bài học')).toBeVisible()
    expect(await readStoredCompletions(page)).toHaveLength(1)
  })

  test('supports direct URL 404 recovery and keyboard-only quiz operation', async ({ page }) => {
    await page.goto('/learn/hangeul/khong-ton-tai')
    await expect(page.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeVisible()
    await page.getByRole('link', { name: 'Về lộ trình' }).click()
    await expect(page).toHaveURL('/learn')

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/learn/hangeul/nguyen-am-co-ban')

    // Operate character selector and radio quiz with keyboard
    await page.getByRole('button', { name: 'ㅓ' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 2, name: 'ㅓ' })).toBeVisible()

    const q1First = page.locator('fieldset.quiz-question').nth(0).locator('input[type="radio"]').first()
    await q1First.focus()
    await page.keyboard.press('Space')

    const q2First = page.locator('fieldset.quiz-question').nth(1).locator('input[type="radio"]').first()
    await q2First.focus()
    await page.keyboard.press('ArrowRight')
    await page.getByRole('button', { name: 'Nộp bài' }).focus()
    await page.keyboard.press('Enter')

    await expect(page.getByRole('status').filter({ hasText: 'Hoàn thành bài học (2/2 câu đúng)' })).toBeVisible()
  })

  test('has no horizontal overflow across 360, 768, 1440px and passes axe WCAG 2.2 AA', async ({ page, browserName }) => {
    const routes = ['/', '/learn', '/learn/hangeul/nguyen-am-co-ban']

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      for (const route of routes) {
        await page.goto(route)
        await expect(page.locator('main h1')).toBeVisible()
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        )
        expect(overflow, `Overflow at ${viewport.name} on ${route}`).toBe(false)

        if (browserName === 'chromium' && viewport.width === 360) {
          const audit = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze()
          expect(audit.violations, `Axe violations on ${route}`).toEqual([])
        }
      }
    }

    if (browserName === 'chromium') {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/learn/hangeul/nguyen-am-co-ban')
      const groups = page.locator('fieldset.quiz-question')
      await groups.nth(0).locator('input[value="option-a"]').check()
      await groups.nth(1).locator('input[value="option-u"]').check()
      await page.getByRole('button', { name: 'Nộp bài' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Hoàn thành bài học' })).toBeVisible()

      const postQuizAudit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(postQuizAudit.violations).toEqual([])
    }
  })
})

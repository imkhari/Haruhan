import { registerProgressMember } from './progress-member'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => { await page.goto('/account'); await registerProgressMember(page) })

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
] as const

test.describe('Step 3 Vocab & Review PostgreSQL flow', () => {
  test('learns TOPIK I vocab, syncs romanization setting, completes review in PostgreSQL, and recovers from API error', async ({ page }, testInfo) => {
    const isPublishedProject = testInfo.project.name.includes('published')
    if (isPublishedProject) {
      await page.goto('/vocab')
      await expect(page.getByRole('heading', { level: 1, name: 'Từ vựng theo chủ đề' })).toBeVisible()
      await expect(page.getByText('Nội dung từ vựng TOPIK I đang chờ duyệt xuất bản.')).toBeVisible()
      await page.goto('/review')
      await expect(page.getByRole('heading', { level: 1, name: 'Ôn tập thông minh' })).toBeVisible()
      await expect(page.getByText(/Bạn chưa hoàn thành bài Hangeul hoặc từ vựng nào/)).toBeVisible()
      return
    }

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/vocab')

    await expect(page.getByRole('heading', { level: 1, name: 'Từ vựng theo chủ đề' })).toBeVisible()
    await expect(page.getByText('0/18 từ đã nhớ')).toBeVisible()

    // Switch topic to Số đếm nền tảng
    const numbersTab = page.getByRole('button', { name: /Số đếm nền tảng \(0\/6\)/ })
    await numbersTab.click()
    await expect(numbersTab).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('heading', { level: 2, name: 'Số đếm nền tảng' })).toBeVisible()

    // Switch back to Chào hỏi & Giao tiếp cơ bản, test audio button, and mark 안녕하세요 as learned
    await page.getByRole('button', { name: /Chào hỏi & Giao tiếp cơ bản \(0\/6\)/ }).click()
    const firstCard = page.locator('.vocab-card').filter({ hasText: '안녕하세요' })
    await expect(firstCard.getByRole('button', { name: 'Nghe phát âm cho 안녕하세요' })).toBeVisible()
    await firstCard.getByRole('button', { name: 'Đánh dấu đã nhớ' }).click()

    await expect(page.getByText('1/18 từ đã nhớ')).toBeVisible()
    await expect(firstCard.getByText('✓ Đã nhớ')).toBeVisible()

    // Reload to confirm PostgreSQL persistence
    await page.reload()
    await expect(page.getByText('1/18 từ đã nhớ')).toBeVisible()
    await expect(
      page.locator('.vocab-card').filter({ hasText: '안녕하세요' }).getByText('✓ Đã nhớ'),
    ).toBeVisible()

    // Turn off romanization in Settings panel and verify on /vocab
    await page.getByLabel('Thanh bên Haru').getByRole('button', { name: 'Cài đặt học tập' }).click()
    const settingsDialog = page.locator('dialog.settings-dialog')
    await expect(settingsDialog).toBeVisible()
    await settingsDialog.getByLabel('Hiển thị phiên âm Latinh').uncheck()
    await settingsDialog.getByRole('button', { name: 'Lưu cài đặt' }).click()
    await expect(settingsDialog.getByText('Đã lưu cài đặt học tập.')).toBeVisible()
    await settingsDialog.getByRole('button', { name: 'Đóng' }).last().click()
    await expect(
      page.locator('.vocab-card').filter({ hasText: '안녕하세요' }).getByText('Phiên âm Latinh đang tắt trong Cài đặt học tập.'),
    ).toBeVisible()

    // Navigate to /review and answer the due vocabulary card
    await page.getByLabel('Thanh bên Haru').getByRole('link', { name: 'Ôn tập' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ôn tập thông minh' })).toBeVisible()
    await expect(page.getByText('Chuỗi đúng hiện tại: 0')).toBeVisible()
    await expect(page.locator('.review-prompt-ko')).toHaveText('안녕하세요')

    await page.getByRole('radio', { name: 'Xin chào (lịch sự)' }).check()
    await page.getByRole('button', { name: 'Kiểm tra' }).click()
    await expect(page.getByText('✓ Chính xác!')).toBeVisible()
    await expect(page.getByText('Đã lưu PostgreSQL · Chuỗi đúng mới: 1')).toBeVisible()

    await page.getByRole('button', { name: 'Hoàn tất phiên ôn tập' }).click()
    await expect(page.getByText(/Bạn đã hoàn thành các mục ôn tập đến hạn/)).toBeVisible()

    // Reload /review to confirm next_review_at stored in PostgreSQL hides answered item from due queue
    await page.reload()
    await expect(page.getByText(/Bạn đã hoàn thành các mục ôn tập đến hạn/)).toBeVisible()

    // Simulate temporary PostgreSQL/API failure on /vocab and verify Retry recovery
    let failVocabRequest = true
    await page.route('**/api/vocab/progress', async (route) => {
      if (failVocabRequest) {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'PostgreSQL tạm gián đoạn.' }),
        })
        return
      }
      await route.continue()
    })

    await page.goto('/vocab')
    await expect(page.getByRole('alert')).toContainText('PostgreSQL tạm gián đoạn.')
    failVocabRequest = false
    await page.getByRole('button', { name: 'Thử lại' }).click()
    await expect(page.getByText('1/18 từ đã nhớ')).toBeVisible()
  })

  for (const viewport of VIEWPORTS) {
    test(`keeps /vocab and /review accessible without overflow at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })

      for (const routePath of ['/vocab', '/review']) {
        await page.goto(routePath)
        await expect(page.locator('main h1')).toBeVisible()
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth
        })
        expect(overflow).toBe(false)

        const axeResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
        expect(axeResults.violations).toEqual([])
      }
    })
  }
})

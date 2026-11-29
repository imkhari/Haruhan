import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
] as const

test.describe('Step 4 Textbook & Grammar PostgreSQL flow', () => {
  test('opens Sơ cấp 1 from home shelf, completes flashcard/typing/unit progress in PostgreSQL, and syncs /grammar & /review', async ({ page }, testInfo) => {
    const isPublishedProject = testInfo.project.name.includes('published')
    if (isPublishedProject) {
      await page.goto('/grammar')
      await expect(page.getByRole('heading', { level: 1, name: 'Ngữ pháp tiếng Hàn' })).toBeVisible()
      await expect(page.getByText('Nội dung ngữ pháp đang chờ duyệt xuất bản.')).toBeVisible()
      return
    }

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    // Click Quyển 1 in Tiếng Hàn tổng hợp shelf -> /textbook/so-cap-1
    await page.getByRole('link', { name: /Quyển 1/ }).click()
    await expect(page).toHaveURL(/\/textbook\/so-cap-1$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Tiếng Hàn Sơ cấp 1' })).toBeVisible()
    await expect(page.getByText('0/15 bài (0% hoàn thành)')).toBeVisible()

    // Open Bài 1 -> /textbook/so-cap-1/bai-1
    await page.getByRole('link', { name: /Giới thiệu quốc gia và nghề nghiệp/ }).click()
    await expect(page).toHaveURL(/\/textbook\/so-cap-1\/bai-1$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Giới thiệu quốc gia và nghề nghiệp')

    // Flashcard flip + mark first word Đã thuộc
    await expect(page.getByText('1 / 12')).toBeVisible()
    await page.locator('.flashcard-card').click()
    await expect(page.locator('.flashcard-card')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('HÀN QUỐC (韓國)').first()).toBeVisible()

    await page.getByRole('button', { name: '✓ Đã thuộc' }).click()
    await expect(page.getByText('1/12 từ')).toBeVisible()

    // Switch to Gõ từ vựng mode & check accessible validation + NFC Hangul typing
    await page.getByRole('tab', { name: 'Gõ từ vựng' }).click()
    const typingInput = page.getByLabel('Nhập từ tiếng Hàn (Hangul)')
    await expect(typingInput).toHaveAttribute('aria-invalid', 'false')

    await page.getByRole('button', { name: 'Kiểm tra' }).click()
    await expect(typingInput).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('alert')).toContainText('Vui lòng gõ từ tiếng Hàn')

    await typingInput.fill('한국')
    await page.getByRole('button', { name: 'Kiểm tra' }).click()
    await expect(page.getByText(/Chính xác! "한국"/)).toBeVisible()

    // Check Ngữ pháp tab inside the unit
    await page.getByRole('tab', { name: /Ngữ pháp \(2\)/ }).click()
    await expect(page.getByText('N + 입니다 / 입니까?')).toBeVisible()

    // Switch back to Từ vựng, queue all 12 words to /review, and mark unit completed
    await page.getByRole('tab', { name: /Từ vựng \(12\)/ }).click()
    await page.getByRole('button', { name: '★ Thêm cả bài vào ôn tập' }).click()
    await expect(page.getByText(/Đã đưa 12 từ vựng của bài vào lịch ôn tập/)).toBeVisible()

    await page.getByRole('button', { name: 'Đánh dấu hoàn thành bài' }).click()
    await expect(page.getByRole('button', { name: '✓ Đã hoàn thành bài' })).toBeDisabled()

    // Reload unit & verify volume progress saved in PostgreSQL
    await page.reload()
    await expect(page.getByRole('button', { name: '✓ Đã hoàn thành bài' })).toBeDisabled()
    await expect(page.getByText('1/12 từ')).toBeVisible()

    await page.getByRole('link', { name: '< Danh sách bài' }).click()
    await expect(page.getByText('1/15 bài (7% hoàn thành)')).toBeVisible()
    await expect(page.getByText('✓ Hoàn thành')).toBeVisible()

    // Verify /grammar route renders active Sơ cấp 1 grammar points
    await page.getByLabel('Thanh bên Haru').getByRole('link', { name: 'Ngữ pháp' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ngữ pháp tiếng Hàn' })).toBeVisible()
    await expect(page.getByText('N + 입니다 / 입니까?').first()).toBeVisible()

    // Verify queued textbook word appears on /review
    await page.getByLabel('Thanh bên Haru').getByRole('link', { name: 'Ôn tập' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ôn tập thông minh' })).toBeVisible()
    await expect(page.getByText('Giáo trình')).toBeVisible()
  })

  for (const viewport of VIEWPORTS) {
    test(`keeps /textbook and /grammar accessible without overflow at ${viewport.name}`, async ({ page }, testInfo) => {
      if (testInfo.project.name.includes('published')) return
      await page.setViewportSize({ width: viewport.width, height: viewport.height })

      for (const routePath of ['/textbook/so-cap-1', '/textbook/so-cap-1/bai-1', '/grammar']) {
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

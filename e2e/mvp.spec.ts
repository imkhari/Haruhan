import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
] as const

async function checkAccessibilityAndLayout(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([])

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(hasHorizontalOverflow).toBe(false)
}

async function selectQuizOption(page: Page, questionText: string, glyph: string) {
  const group = page.getByRole('group', { name: new RegExp(questionText) })
  await group.getByRole('radio', { name: glyph }).click()
}

test.describe('Haru PostgreSQL + App Shell E2E', () => {
  test('supports study-first dashboard, learning quiz persistence, settings sync, account upgrade/login, and retry recovery', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    // Guest session starts cleanly against PostgreSQL and renders Study-first Dashboard
    await expect(page.getByRole('heading', { level: 1, name: 'Học tiếng Hàn, từng bước mỗi ngày.' })).toBeVisible()
    await expect(page.getByRole('progressbar')).toHaveCount(0)
    await expect(page.getByLabel('Thanh bên Haru')).toBeVisible()

    // Mode switcher tabs switch cleanly without color-only state
    const topicTab = page.getByRole('tab', { name: /Theo chủ đề/ })
    await topicTab.click()
    await expect(topicTab).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('heading', { level: 3, name: 'Từ vựng theo chủ đề' })).toBeVisible()

    const pathTab = page.getByRole('tab', { name: /Theo giáo trình/ })
    await pathTab.click()
    await expect(pathTab).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('heading', { level: 3, name: 'Tiếng Hàn tổng hợp' })).toBeVisible()

    // Dictionary route now offers a real search form without sign-in gating
    await page.getByLabel('Thanh bên Haru').getByRole('link', { name: 'Tra từ điển' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Tra từ điển' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Từ tiếng Hàn' })).toBeVisible()
    await page.getByLabel('Thanh bên Haru').getByRole('link', { name: 'Trang chủ', exact: true }).click()

    // Primary CTA leads directly to the Hangeul lesson
    await page.goto('/learn/hangeul/nguyen-am-co-ban')
    await expect(page).toHaveURL(/\/learn\/hangeul\/nguyen-am-co-ban/)
    await expect(page.getByText(/Phiên âm:\s*a/)).toBeVisible()

    // Update learning preferences and verify PostgreSQL persistence + live effect across reload
    await page.getByLabel('Thanh bên Haru').getByRole('button', { name: 'Cài đặt học tập' }).click()
    const settingsDialog = page.locator('dialog.settings-dialog')
    await expect(settingsDialog).toBeVisible()
    await settingsDialog.getByLabel('Hiển thị phiên âm Latinh').uncheck()
    await settingsDialog.getByRole('radio', { name: '0.8x · Chậm' }).click()
    await settingsDialog.getByRole('radio', { name: 'Lớn' }).click()
    await settingsDialog.getByRole('button', { name: 'Lưu cài đặt' }).click()
    await expect(settingsDialog.getByText('Đã lưu cài đặt học tập.')).toBeVisible()
    await settingsDialog.getByRole('button', { name: 'Đóng' }).last().click()
    await expect(settingsDialog).toBeHidden()

    await page.reload()
    await expect(page.getByText('Phiên âm Latinh đang tắt trong Cài đặt học tập.')).toBeVisible()
    await expect(page.locator('.app-shell')).toHaveClass(/text-scale-large/)
    const audioRate = await page.locator('.character-detail audio').evaluate((el: HTMLAudioElement) => el.playbackRate)
    expect(audioRate).toBe(0.8)

    // Quiz incomplete -> wrong retry -> save retry failure -> PostgreSQL persistence
    await page.getByRole('button', { name: 'Nộp bài' }).click()
    await expect(page.getByText(/Vui lòng chọn đáp án cho tất cả câu hỏi/)).toBeVisible()

    await selectQuizOption(page, 'Câu 1', 'ㅓ')
    await selectQuizOption(page, 'Câu 2', 'ㅗ')
    await selectQuizOption(page, 'Câu 3', 'ㅓ')
    await page.getByRole('button', { name: 'Nộp bài' }).click()
    await expect(page.getByText(/Bạn trả lời đúng 0\/3 câu/)).toBeVisible()
    await page.getByRole('button', { name: 'Làm lại quiz' }).click()

    // Intercept completion POST once to test explicit DB failure + retry save UI
    let failCompletionOnce = true
    await page.route('**/progress/lessons/*/complete', async (route) => {
      if (failCompletionOnce) {
        failCompletionOnce = false
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'DATABASE_UNAVAILABLE', message: 'PostgreSQL tạm gián đoạn.' }),
        })
        return
      }
      await route.continue()
    })

    await selectQuizOption(page, 'Câu 1', 'ㅏ')
    await selectQuizOption(page, 'Câu 2', 'ㅜ')
    await selectQuizOption(page, 'Câu 3', 'ㅏ')
    await page.getByRole('button', { name: 'Nộp bài' }).click()

    await expect(page.getByText(/chưa lưu được tiến độ/i)).toBeVisible()
    await page.getByRole('button', { name: 'Thử lưu lại' }).click()
    await expect(page.getByText(/Tiến độ đã được lưu\./)).toBeVisible()

    await page.getByRole('link', { name: 'Sang bài tiếp theo' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Đọc 11 nguyên âm mở rộng' })).toBeVisible()
    await page.getByRole('link', { name: 'Về lộ trình', exact: true }).first().click()
    await page.locator('.journey-lessons summary').click()
    await expect(page.getByRole('region', { name: /Nhóm 7/ })).toBeVisible()
    await page.getByRole('list', { name: 'Các chặng học' }).getByRole('link', { name: /^Nguyên âm cơ bản/ }).click()
    await expect(page.getByText('✓ Đã hoàn thành bài học')).toBeVisible()

    // Reload Home & Learn to prove progress is persisted in PostgreSQL
    await page.goto('/')
    await expect(page.getByRole('progressbar')).toHaveCount(0)
    await page.goto('/learn')
    await page.locator('.journey-lessons summary').click()
    await expect(page.getByText('✓ Đã hoàn thành')).toBeHidden()

    // Verify Account Upgrade preserves guest progress & supports Logout/Login
    const email = `e2e-${Date.now()}-${testInfo.project.name}@haru.vn`
    await page.getByLabel('Thanh bên Haru').getByRole('link', { name: 'Tài khoản' }).click()
    await expect(page.locator('.account-note')).toBeVisible()
    await page.getByLabel('Email').fill(email)
    await page.locator('#account-password').fill('haru-password-2026')
    await page.getByLabel('Nhập lại mật khẩu', { exact: true }).fill('haru-password-2026')
    await page.getByRole('button', { name: 'Tạo tài khoản Haru' }).click()
    await expect(page.getByRole('main').getByText(new RegExp(`Đang đăng nhập bằng\\s*${email}`))).toBeVisible()

    // Progress remains 1/7 after upgrading guest -> registered account
    await page.goto('/')
    await expect(page.getByText('1/7 bài (14%)')).toBeVisible()

    // Logout -> login restores exact 1/7 progress and custom romanization setting
    await page.goto('/account')
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
    await expect(page.locator('.account-signed-out')).toBeVisible()

    await page.getByRole('button', { name: 'Đăng nhập tài khoản có sẵn' }).click()
    await page.getByLabel('Email').fill(email)
    await page.locator('#account-password').fill('haru-password-2026')
    await page.locator('form.account-form').getByRole('button', { name: 'Đăng nhập' }).click()
    await expect(page.getByRole('main').getByText(new RegExp(`Đang đăng nhập bằng\\s*${email}`))).toBeVisible()

    await page.goto('/learn/hangeul/nguyen-am-co-ban')
    await expect(page.getByText('✓ Đã hoàn thành')).toBeVisible()
    await expect(page.getByText('Phiên âm Latinh đang tắt trong Cài đặt học tập.')).toBeVisible()

    // Simulate API outage on progress fetch -> displays Retry -> recovers cleanly
    let progressUnavailable = true
    await page.route('**/progress', async (route) => {
      if (route.request().method() === 'GET' && progressUnavailable) {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'DATABASE_UNAVAILABLE', message: 'Mất kết nối PostgreSQL tạm thời.' }),
        })
        return
      }
      await route.continue()
    })

    await page.goto('/')
    const summary = page.getByRole('region', { name: 'Học tiếng Hàn, từng bước mỗi ngày.' })
    await expect(summary.getByRole('alert')).toHaveText(/Mất kết nối PostgreSQL tạm thời\./)
    await expect(summary.getByRole('progressbar')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Tiếng Hàn tổng hợp', level: 3 })).toBeVisible()
    progressUnavailable = false
    await summary.getByRole('button', { name: 'Thử lại' }).click()
    await expect(page.getByText('1/7 bài (14%)')).toBeVisible()
  })

  test('applies shared pronunciation preferences and stops audio when selection changes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/alphabet')
    await expect(page.getByText(/Phiên âm:\s*a/)).toBeVisible()
    await page.getByLabel('Thanh bên Haru').getByRole('button', { name: 'Cài đặt học tập' }).click()
    const settings = page.locator('dialog.settings-dialog')
    await settings.getByLabel('Hiển thị phiên âm Latinh').uncheck()
    await settings.getByRole('radio', { name: /1.25x/ }).click()
    await settings.getByRole('button', { name: 'Lưu cài đặt' }).click()
    await expect(settings.getByText('Đã lưu cài đặt học tập.')).toBeVisible()
    await settings.getByRole('button', { name: 'Đóng' }).last().click()
    await expect(page.getByText('Phiên âm Latinh đang tắt trong Cài đặt học tập.')).toBeVisible()
    await expect.poll(() => page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(1.25)

    await page.getByRole('button', { name: 'Nghe phát âm cho ㅏ' }).click()
    await expect(page.getByRole('button', { name: 'Dừng nghe cho ㅏ' })).toBeVisible()
    const oldAudio = await page.locator('audio').elementHandle()
    try {
      await page.getByRole('button', { name: 'ㅡ', exact: true }).click()
      expect(await oldAudio?.evaluate((audio: HTMLAudioElement) => audio.paused)).toBe(true)
    } finally {
      await oldAudio?.dispose()
    }
    await page.reload()
    await expect(page.getByText('Phiên âm Latinh đang tắt trong Cài đặt học tập.')).toBeVisible()
    await expect.poll(() => page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(1.25)
  })

  for (const vp of VIEWPORTS) {
    test(`passes WCAG 2.2 AA and responsive drawer/layout checks at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      await page.goto('/')
      const summary = page.getByRole('region', { name: 'Học tiếng Hàn, từng bước mỗi ngày.' })
      await expect(summary.getByRole('link', { name: 'Bắt đầu học' })).toBeInViewport()
      await expect(page.getByRole('heading', { name: 'Tiếng Hàn tổng hợp', level: 3 })).toBeInViewport()
      const textbooks = page.getByRole('list', { name: 'Sáu quyển Tiếng Hàn tổng hợp' })
      await expect(textbooks.getByRole('listitem')).toHaveCount(6)
      await checkAccessibilityAndLayout(page)
      const pathTab = page.getByRole('tab', { name: 'Theo giáo trình' })
      const topicTab = page.getByRole('tab', { name: 'Theo chủ đề' })
      await pathTab.focus()
      await page.keyboard.press('ArrowRight')
      await expect(topicTab).toBeFocused()
      await expect(topicTab).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('ArrowLeft')
      await expect(pathTab).toBeFocused()
      await expect(pathTab).toHaveAttribute('aria-selected', 'true')

      if (vp.width < 1024) {
        const menuBtn = page.getByRole('button', { name: 'Mở menu điều hướng' })
        await expect(menuBtn).toBeVisible()
        for (const control of [menuBtn, pathTab, topicTab, summary.getByRole('link', { name: 'Bắt đầu học' })]) {
          const box = await control.boundingBox()
          expect(box?.width).toBeGreaterThanOrEqual(44)
          expect(box?.height).toBeGreaterThanOrEqual(44)
        }
        await menuBtn.click()
        const drawer = page.locator('dialog.nav-drawer-dialog')
        await expect(drawer).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(drawer).toBeHidden()
        await expect(menuBtn).toBeFocused()
      } else {
        await expect(page.getByLabel('Thanh bên Haru')).toBeVisible()
      }

      await page.goto('/learn')
      await expect(page.getByRole('heading', { level: 1, name: 'Lộ trình học tiếng Hàn' })).toBeVisible()
      const timeline = page.getByRole('list', { name: 'Các chặng học' })
      await expect(timeline.getByRole('heading', { level: 2 })).toHaveCount(7)
      await page.locator('.journey-lessons summary').click()
      await expect(timeline.getByText('Bài tiếp theo', { exact: true })).toBeHidden()
      await checkAccessibilityAndLayout(page)

      if (vp.width >= 1024) {
        const sidebar = page.getByRole('complementary', { name: 'Điều hướng Haru' })
        const initialTop = await sidebar.evaluate((element) => element.getBoundingClientRect().top)
        const contentScroll = page.locator('.shell-body')
        await contentScroll.evaluate((element) => { element.scrollTop = element.scrollHeight })
        await expect.poll(() => contentScroll.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
        await expect.poll(() => sidebar.evaluate((element, top) => (
          Math.abs(element.getBoundingClientRect().top - top)
        ), initialTop)).toBeLessThanOrEqual(1)
      }

      const lessonRow = timeline.getByRole('link', { name: 'Nguyên âm cơ bản' })
      await lessonRow.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('heading', { level: 1, name: 'Nguyên âm cơ bản' })).toBeVisible()
      await page.locator('.glyph-grid').scrollIntoViewIfNeeded()
      await checkAccessibilityAndLayout(page)

      await page.goto('/alphabet')
      await expect(page.getByRole('heading', { level: 1, name: 'Bảng chữ cái Hangeul' })).toBeVisible()
      await expect(page.getByText('Phiên khách', { exact: true }).first()).toBeAttached()
      await expect.poll(() => page.locator('.sidebar-nav').first().textContent()).toContain('Phiên khách')
      const extendedVowels = page.getByRole('button', { name: 'Nguyên âm mở rộng' })
      await extendedVowels.focus()
      await expect(extendedVowels).toBeFocused()
      await extendedVowels.press('Enter')
      await expect(extendedVowels).toHaveAttribute('aria-pressed', 'true')
      const ye = page.getByRole('button', { name: 'ㅖ', exact: true })
      await ye.focus()
      await expect(ye).toBeFocused()
      await ye.press('Space')
      await expect(ye).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('heading', { name: 'ㅖ', exact: true })).toBeVisible()
      // Inspect the complete grid rather than a row partially clipped by the sticky header.
      await page.locator('.glyph-grid').scrollIntoViewIfNeeded()
      await checkAccessibilityAndLayout(page)
      await page.goto('/learn/hangeul/patchim-va-am-tiet-cvc')
      await page.getByRole('button', { name: '갇', exact: true }).click()
      await expect(page.getByText('Chưa có bản ghi phát âm.')).toBeVisible()

      await page.goto('/account')
      await expect(page.getByRole('heading', { level: 1, name: 'Tài khoản Haru' })).toBeVisible()
      await checkAccessibilityAndLayout(page)

      if (vp.width >= 1024) {
        await page.getByLabel('Thanh bên Haru').getByRole('button', { name: 'Cài đặt học tập' }).click()
        await expect(page.locator('dialog.settings-dialog')).toBeVisible()
        await checkAccessibilityAndLayout(page)
        await page.keyboard.press('Escape')
        await expect(page.locator('dialog.settings-dialog')).toBeHidden()
      }
    })
  }
})

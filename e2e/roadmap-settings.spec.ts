import { registerProgressMember } from './progress-member'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => { await page.goto('/account'); await registerProgressMember(page) })

test('journey cards, settings and responsive keyboard access', async ({ page }) => {
  await page.goto('/learn')
  await expect(page.getByRole('heading', { name: 'Lộ trình học tiếng Hàn', exact: true })).toBeVisible()
  await expect(page.locator('.stage-timeline > li')).toHaveCount(7)
  await expect(page.locator('.journey-progress').first()).toContainText('/7 bài hoàn thành')
  const details = page.locator('.journey-lessons')
  await details.locator('summary').click()
  await expect(details.getByRole('link')).toHaveCount(7)
  await page.getByRole('link', { name: 'Vào học', exact: false }).first().click()
  await expect(page).toHaveURL(/textbook\/so-cap-1/)
  await page.goto('/learn')
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    if (width >= 768) {
      for (const id of ['so-cap-1','so-cap-2','trung-cap-1']) {
        const stage=page.locator(`[data-stage="${id}"]`)
        const badge=await stage.locator('.timeline-stage-header > .pill').boundingBox()
        const action=await stage.locator('.timeline-link').boundingBox()
        expect(Math.abs((badge!.x+badge!.width)-(action!.x+action!.width))).toBeLessThanOrEqual(2)
      }
    }
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([])
    if (width === 1440) await page.screenshot({ path: test.info().outputPath('roadmap-desktop.png') })
    await page.getByRole('button', { name: 'Cài đặt học tập', exact: true }).filter({ visible: true }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Cài đặt học tập' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Yuna · 한국어')).toBeVisible()
    if (width === 1440) await page.screenshot({ path: test.info().outputPath('settings-desktop.png') })
    await dialog.getByRole('radio', { name: /0.8x/ }).click()
    await dialog.getByRole('radio', { name: 'Lớn' }).click()
    await expect(dialog.locator('.settings-preview')).toHaveAttribute('data-scale', 'large')
    await dialog.getByRole('button', { name: 'Lưu cài đặt' }).click()
    await expect(dialog.getByRole('status')).toContainText('Đã lưu cài đặt học tập.')
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([])
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
  }
  await page.reload()
  await page.getByRole('button', { name: 'Cài đặt học tập', exact: true }).filter({ visible: true }).first().click()
  await expect(page.getByRole('radio', { name: /0.8x/ })).toHaveAttribute('aria-checked', 'true')
})

test('failed progress and preference writes remain explicit and recoverable', async ({ page }) => {
  await page.route('**/api/textbook/progress', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Tiến độ tạm gián đoạn.' }) }))
  await page.goto('/learn')
  await expect(page.getByRole('alert')).toContainText('Chưa tải được tiến độ giáo trình')
  await expect(page.locator('.journey-progress').nth(1)).toContainText('Chưa tải được tiến độ')
  await page.unroute('**/api/textbook/progress')
  await page.getByRole('button', { name: 'Thử lại tiến độ giáo trình' }).click()
  await expect(page.locator('.journey-progress').nth(1)).toContainText('0/15 bài hoàn thành')
  await page.getByRole('button', { name: 'Cài đặt học tập', exact: true }).filter({ visible: true }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Cài đặt học tập' })
  await dialog.getByRole('radio', { name: 'Lớn' }).click()
  await page.route('**/api/preferences', async (route) => {
    if (route.request().method() === 'PUT') await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Chưa lưu được cài đặt.' }) })
    else await route.continue()
  })
  await dialog.getByRole('button', { name: 'Lưu cài đặt' }).click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(dialog.getByRole('radio', { name: 'Lớn' })).toHaveAttribute('aria-checked', 'true')
  await page.unroute('**/api/preferences')
  await dialog.getByRole('button', { name: 'Lưu cài đặt' }).click()
  await expect(dialog.getByRole('status')).toContainText('Đã lưu cài đặt học tập.')
})

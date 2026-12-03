import { expect, test } from '@playwright/test'

test.describe('Production builds with published and draft fixtures', () => {
  test.use({ baseURL: 'http://127.0.0.1:4174' })

  test('lists the published lesson and keeps drafts out of the path and direct routes', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('progressbar')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Bắt đầu học' })).toBeVisible()

    await page.goto('/learn')
    await expect(page.getByRole('heading', { level: 4, name: 'Bài đã xuất bản dùng trong kiểm thử' })).toBeVisible()
    await expect(page.getByText('Bài nháp dùng trong kiểm thử')).toHaveCount(0)
    await page.getByRole('link', { name: 'Bài đã xuất bản dùng trong kiểm thử' }).click({
      position: { x: 4, y: 4 },
    })
    await expect(page.getByRole('heading', { level: 1, name: 'Bài đã xuất bản dùng trong kiểm thử' })).toBeVisible()

    await page.goto('/alphabet')
    await expect(page.getByRole('heading', { level: 1, name: 'Bảng chữ cái Hangeul' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'ㅏ', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'ㅖ', exact: true })).toHaveCount(0)
    await expect(page.locator('audio')).toHaveCount(0)

    await page.goto('/learn/hangeul/e2e-draft-lesson')
    await expect(page.getByRole('heading', { level: 1, name: 'Không tìm thấy bài học' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Về lộ trình học' })).toBeVisible()
  })
})

import { expect, test } from '@playwright/test'

test('light theme keeps white outer background and signed-out notice offers explicit recovery', async ({ page }) => {
  await page.goto('/account')
  await expect(page.locator('.session-pill').first()).toHaveText('Phiên khách')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Phiên không còn hợp lệ.' }) }))
  await page.reload()
  await page.goto('/')
  await expect(page.locator('.connection-notice,.progress-signin')).toHaveCount(0)
  await page.goto('/learn')
  await expect(page.locator('.progress-signin')).toContainText('Đăng nhập để lưu và xem tiến độ')
  await expect(page.locator('.progress-signin').getByRole('link')).toHaveAttribute('href','/account')
})

import { expect, type Page } from '@playwright/test'
export async function registerProgressMember(page: Page) {
  await expect(page.locator('.session-pill').first()).toHaveText('Phiên khách')
  const token = await page.evaluate(() => localStorage.getItem('haru.sessionToken'))
  const response = await page.request.post('/api/auth/register', { headers: { authorization: `Bearer ${token}` }, data: { email: `member-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`, password: 'password-123' } })
  expect(response.status()).toBe(201)
  const member = await response.json()
  await page.evaluate(token => localStorage.setItem('haru.sessionToken', token), member.token)
  await page.reload()
  await expect(page.locator('.app-shell')).toHaveAttribute('data-learner','member')
}

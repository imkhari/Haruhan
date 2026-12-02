import { expect, test } from '@playwright/test'

test('support is reachable from the footer and survives a deep-link reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Hỗ trợ', exact: true }).click()
  await expect(page).toHaveURL(/\/support$/)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Hỗ trợ Haru' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'letuankhai.hk@gmail.com' })).toHaveAttribute('href', 'mailto:letuankhai.hk@gmail.com')
})

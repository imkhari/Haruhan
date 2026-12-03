import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('appearance saves, survives reload, follows system and stays accessible', async ({ page }) => {
  await page.goto('/learn')
  await expect(page.locator('.session-pill').first()).toHaveText('Phiên khách')
  const open = async () => {
    await page.getByRole('button', { name: 'Cài đặt học tập', exact: true }).filter({ visible: true }).first().click()
    return page.getByRole('dialog', { name: 'Cài đặt học tập' })
  }
  let dialog = await open()
  await dialog.getByRole('button', { name: 'Tối', exact: true }).click()
  await dialog.getByRole('button', { name: 'Tím', exact: true }).click()
  await dialog.getByRole('button', { name: /Aa 한글.*Itim/ }).click()
  await dialog.getByRole('button', { name: 'Lưu cài đặt' }).click()
  await expect(dialog.getByRole('status')).toContainText('Đã lưu cài đặt')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'purple')
  await expect(page.locator('html')).toHaveAttribute('data-font', 'itim')
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect((await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([])
  }
  await page.keyboard.press('Escape')
  for (const route of ['/learn', '/', '/alphabet', '/textbook/so-cap-1', '/review']) {
    await page.goto(route)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('.session-pill').first()).toHaveText('Phiên khách')
    expect((await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([])
  }
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-font', 'itim')
  dialog = await open()
  await dialog.getByRole('button', { name: 'Hệ thống', exact: true }).click()
  await dialog.getByRole('button', { name: /Aa 한글.*Baloo 2/ }).click()
  await dialog.getByRole('button', { name: 'Lưu cài đặt' }).click()
  await expect(dialog.getByRole('status')).toContainText('Đã lưu')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveAttribute('data-font', 'baloo')
  await page.screenshot({ path: test.info().outputPath('appearance-dark.png') })
})

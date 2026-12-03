import { registerProgressMember } from './progress-member'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => { await page.goto('/account'); await registerProgressMember(page) })
import { readFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync(new URL('../packages/content/data/textbook.json', import.meta.url), 'utf8')) as { units: { id: string; vocab: unknown[] }[] }
const wordCount = catalog.units.find((unit) => unit.id === 'so-cap-2-bai-1')!.vocab.length

test('opens Sơ cấp 2 in textbook and grammar and saves a vocabulary state', async ({ page }) => {
  await page.goto('/textbook/so-cap-2')
  await expect(page.getByRole('heading', { level: 1, name: 'Tiếng Hàn Sơ cấp 2' })).toBeVisible()
  await expect(page.locator('.textbook-units-grid > li')).toHaveCount(15)
  await page.getByRole('link', { name: /Gặp gỡ/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Gặp gỡ')
  await expect(page.locator('.flashcard-audio').getByRole('button', { name: 'Nghe phát âm cho 남편' })).toBeVisible()
  await page.locator('.flashcard-card').click()
  await expect(page.locator('.flashcard-card').getByText('제 남편은 회사원이에요.')).toBeVisible()
  await page.getByRole('button', { name: '✓ Đã thuộc' }).click()
  await page.reload()
  await expect(page.getByText(`1/${wordCount} từ`)).toBeVisible()
  await page.goto('/grammar/so-cap-2')
  await page.getByRole('link', { name: /Gặp gỡ/ }).click()
  await page.getByRole('link', { name: /N \+ 의/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('N + 의')
})

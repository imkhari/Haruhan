import { expect, test } from '@playwright/test'

test('opens Trung cấp 3, plays a vocabulary entry and finds grammar', async ({ page }) => {
  await page.goto('/textbook/trung-cap-1')
  await expect(page.getByRole('heading', { level: 1, name: 'Tiếng Hàn Trung cấp 3' })).toBeVisible()
  await expect(page.locator('.textbook-units-grid > li')).toHaveCount(15)
  await page.getByRole('link', { name: /Sinh hoạt trường học/ }).click()
  await expect(page.locator('.flashcard-audio').getByRole('button', { name: 'Nghe phát âm cho 학기' })).toBeVisible()
  await page.locator('.flashcard-audio').getByRole('button', { name: 'Nghe phát âm cho 학기' }).click()
  await page.locator('.flashcard-card').click()
  await expect(page.locator('.flashcard-card').getByText('이번 학기에는 한국어를 공부해요.')).toBeVisible()
  await page.goto('/grammar/trung-cap-1')
  await page.getByRole('link', { name: /Sinh hoạt trường học/ }).click()
  await page.getByRole('link', { name: /N \+ 밖에/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('N + 밖에')
})

test('opens all 15 units with pronunciation available', async ({ page }) => {
  test.setTimeout(90_000)
  for (let number = 1; number <= 15; number += 1) {
    await page.goto(`/textbook/trung-cap-1/bai-${number}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('.flashcard-audio').getByRole('button', { name: /Nghe phát âm cho/ })).toBeVisible({ timeout: 15_000 })
  }
  await page.locator('.flashcard-audio').getByRole('button', { name: /Nghe phát âm cho/ }).click()
})

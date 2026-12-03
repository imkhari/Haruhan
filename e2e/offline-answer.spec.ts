import { expect, test } from '@playwright/test'

test('going offline keeps quiz answers and feedback until an explicit save retry', async ({ page, context }) => {
  await page.goto('/learn/hangeul/nguyen-am-co-ban')
  await expect(page.getByLabel('Vị trí học')).toContainText('Vị trí sẽ được lưu')
  for (const [number, glyph] of [[1, 'ㅏ'], [2, 'ㅜ'], [3, 'ㅏ']] as const) {
    await page.getByRole('group', { name: new RegExp(`Câu ${number}`) }).getByRole('radio', { name: glyph, exact: true }).check()
  }
  await context.setOffline(true)
  try {
    await page.getByRole('button', { name: 'Nộp bài', exact: true }).click()
    await expect(page.getByText(/chưa lưu được tiến độ/i)).toBeVisible()
    await expect(page.locator('.quiz-form input:checked')).toHaveCount(3)
    await expect(page.getByText(/Bạn trả lời đúng 3\/3 câu/)).toBeVisible()
  } finally { await context.setOffline(false) }
  await page.getByRole('button', { name: 'Thử lưu lại', exact: true }).click()
  await expect(page.getByText(/Tiến độ đã được lưu\./)).toBeVisible()
  await expect(page.locator('.quiz-form input:checked')).toHaveCount(3)
  await page.reload()
  await expect(page.getByText(/Đã hoàn thành bài học/)).toBeVisible()
})

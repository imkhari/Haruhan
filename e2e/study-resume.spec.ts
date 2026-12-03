import { registerProgressMember } from './progress-member'
import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
const unit = JSON.parse(
  readFileSync(new URL('../packages/content/data/textbook.json', import.meta.url), 'utf8'),
).units.find((u: { id: string }) => u.id === 'so-cap-1-bai-1')
async function checkpoint(page: Page) {
  const token = await page.evaluate(() => localStorage.getItem('haru.sessionToken'))
  const result = await page.request.get('/api/study/checkpoints/textbook/so-cap-1-bai-1', {
    headers: { authorization: `Bearer ${token}` },
  })
  return (await result.json()).checkpoint
}
test('resumes exact shuffled word, direction, grammar and practice across navigation and reload', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.goto('/textbook/so-cap-1/bai-1')
  await registerProgressMember(page)
  await expect(page.getByLabel('Vị trí học')).toContainText('Vị trí sẽ được lưu')
  await page.getByRole('button', { name: 'Xáo trộn', exact: true }).click()
  await page.getByRole('button', { name: 'Sau >', exact: true }).click()
  await page.getByRole('button', { name: 'KO → VI', exact: true }).click()
  const korean = await page.locator('.flashcard-card').textContent()
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.positions.flashcard?.ordinal
    })
    .toBe(1)
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.positions.flashcard?.direction
    })
    .toBe('vi-to-ko')
  await page.goto('/')
  await expect(page.locator('.resume-card')).toContainText('Quyển 1 · Bài 1')
  await expect(page.getByRole('link', { name: 'Tiếp tục học', exact: true })).toHaveCount(1)
  await page.getByRole('link', { name: 'Tiếp tục học', exact: true }).click()
  await expect(page.locator('.flashcard-card')).toHaveText(korean!)
  await expect(page.locator('.flashcard-card')).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('tab', { name: /^Ngữ pháp \(/ }).click()
  const grammarCard=page.locator('.grammar-card').nth(1)
  await page.route('**/api/study/grammar/**', async (route) => {
    if (route.request().method() === 'PUT') await route.fulfill({ status: 503, json: { message: 'temporary' } })
    else await route.continue()
  })
  await grammarCard.getByRole('button', { name: 'Đánh dấu đã xem', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Chưa lưu được trạng thái đã xem ngữ pháp')
  await expect(grammarCard.getByRole('button', { name: 'Đánh dấu đã xem', exact: true })).toBeEnabled()
  await page.unroute('**/api/study/grammar/**')
  await grammarCard.getByRole('button', { name: 'Đánh dấu đã xem', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(
    page.getByText(`Đã xem 1/${unit.grammar.length} mẫu ngữ pháp`, { exact: true }),
  ).toBeVisible()
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.positions.grammar?.itemId
    })
    .toBe(unit.grammar[1].id)
  await page.reload()
  await expect(page.locator('.grammar-card[data-current="true"]')).toContainText(unit.grammar[1].pattern)
  await expect(page.getByRole('button', { name: 'Đã xem mẫu này', exact: true })).toBeDisabled()
  await page.getByRole('tab', { name: /^Từ vựng \(/ }).click()
  await page.getByRole('tab', { name: 'Gõ từ vựng', exact: true }).click()
  await page.getByRole('button', { name: /Từ tiếp/ }).click()
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.mode
    })
    .toBe('typing')
  const typedWord = await page.locator('form.mode-practice-panel').textContent()
  await page.reload()
  await expect(page.getByLabel('Nhập từ tiếng Hàn (Hangul)')).toBeVisible()
  await expect(page.locator('form.mode-practice-panel')).toHaveText(typedWord!)
  await expect(page.getByLabel('Nhập từ tiếng Hàn (Hangul)')).toHaveValue('')
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
test('checkpoint error does not block learning and a remote conflict needs explicit choice', async ({
  page,
}) => {
  await page.goto('/textbook/so-cap-1/bai-1')
  await registerProgressMember(page)
  await expect(page.getByLabel('Vị trí học')).toContainText('Vị trí sẽ được lưu')
  await page.route('**/api/study/checkpoints', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'DATABASE_UNAVAILABLE' }),
    }),
  )
  await page.getByRole('button', { name: 'Sau >', exact: true }).click()
  await expect(page.getByLabel('Vị trí học')).toContainText('Chưa xác nhận')
  await page.getByRole('button', { name: 'Sau >', exact: true }).click()
  await expect(page.locator('.flashcard-toolbar')).toContainText(`3 / ${unit.vocab.length}`)
  await page.unroute('**/api/study/checkpoints')
  await page.getByRole('button', { name: 'Kiểm tra và thử lưu lại', exact: true }).click()
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.positions.flashcard?.ordinal
    })
    .toBe(2)
  const old = await checkpoint(page)
  const token = await page.evaluate(() => localStorage.getItem('haru.sessionToken'))
  const { revision, updatedAt, mutationId, activityOrder, ...draft } = old
  await page.request.put('/api/study/checkpoints', {
    headers: { authorization: `Bearer ${token}` },
    data: {
      draft: {
        ...draft,
        positions: { ...draft.positions, flashcard: { itemId: unit.vocab[4].id, ordinal: 4 } },
      },
      revision,
      mutationId: '11111111-1111-4111-8111-111111111111',
    },
  })
  await page.getByRole('button', { name: 'Sau >', exact: true }).click()
  await expect(page.getByLabel('Vị trí học')).toContainText('cập nhật ở nơi khác')
  await page.getByRole('button', { name: 'Tải vị trí mới', exact: true }).click()
  await expect(page.locator('.flashcard-toolbar')).toContainText(`5 / ${unit.vocab.length}`)
})

test('filtered deck survives reload; completion suggests next without losing review or mixing accounts', async ({
  page,
}, info) => {
  test.setTimeout(60000)
  await page.goto('/textbook/so-cap-1/bai-1')
  await expect(page.getByLabel('Vị trí học')).toContainText('Vị trí sẽ được lưu')
  await page.getByRole('button', { name: '✓ Đã thuộc', exact: true }).click()
  await expect(page.getByText(`1/${unit.vocab.length} từ`, { exact: true })).toBeHidden()
  await page.getByLabel('Lọc thẻ từ vựng', { exact: true }).selectOption('known')
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.positions.flashcard?.filter
    })
    .toBe('known')
  const face = await page.locator('.flashcard-card').textContent()
  await page.reload()
  await expect(page.getByLabel('Lọc thẻ từ vựng', { exact: true })).toHaveValue('known')
  await expect(page.locator('.flashcard-card')).toHaveText(face!)
  await page.getByRole('button', { name: 'Tự đánh dấu hoàn thành bài', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Sang bài tiếp theo', exact: true })).toHaveAttribute(
    'href',
    '/textbook/so-cap-1/bai-2',
  )
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.intent
    })
    .toBe('completed')
  await page.goto('/')
  await expect(page.locator('.resume-card')).toHaveCount(0)
  await page.goto('/textbook/so-cap-1/bai-1')
  await expect(page.getByLabel('Lọc thẻ từ vựng', { exact: true })).toHaveValue('known')
  await page.getByRole('tab', { name: /^Ngữ pháp \(/ }).click()
  await expect
    .poll(async () => {
      const cp = await checkpoint(page)
      return cp?.intent
    })
    .toBe('studying')
  await expect(
    page.getByRole('button', { name: '✓ Đã hoàn thành bài', exact: true }),
  ).toBeDisabled()
  await page.goto('/account')
  await page
    .getByLabel('Email', { exact: true })
    .fill(`resume-${Date.now()}-${info.project.name}@example.test`)
  await page.locator('#account-password').fill('password-123')
  await page.getByLabel('Nhập lại mật khẩu', { exact: true }).fill('password-123')
  await page.getByRole('button', { name: 'Tạo tài khoản Haru', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bảo mật tài khoản' })).toBeVisible()
  await page.goto('/')
  await expect(page.locator('.resume-card')).toContainText('Bài 1')
  await page.goto('/account')
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await page.getByRole('button', { name: 'Tiếp tục học thử (Khách)', exact: true }).click()
  await expect(page.locator('.account-note')).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await expect(page.locator('.resume-card')).toHaveCount(0)
})

test('Hangeul restores the chosen character and quiz region without creating completion', async ({ page }) => {
  await page.goto('/learn/hangeul/nguyen-am-co-ban')
  await registerProgressMember(page)
  await expect(page.getByLabel('Vị trí học')).toContainText('Vị trí sẽ được lưu')
  await page.getByRole('button', { name: 'ㅓ', exact: true }).click()
  await expect(page.getByLabel('Vị trí học')).toContainText('Vị trí đã lưu')
  await page.reload()
  await expect(page.getByRole('button', { name: 'ㅓ', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const firstAnswer = page.locator('.quiz-form input[type="radio"]').first()
  await firstAnswer.check()
  const token = await page.evaluate(() => localStorage.getItem('haru.sessionToken'))
  await expect.poll(async () => {
    const response = await page.request.get('/api/study/checkpoints/hangeul/hangeul-basic-vowels', { headers: { authorization: `Bearer ${token}` } })
    return (await response.json()).checkpoint?.mode
  }).toBe('hangeulQuiz')
  await page.reload()
  await expect(page.getByLabel('Vị trí học')).toContainText('Vị trí đã lưu')
  await expect(page.getByRole('heading', { name: 'Kiểm tra nhận diện', exact: true })).toBeInViewport()
  await expect(page.locator('.quiz-form input:checked')).toHaveCount(0)
  const progress = await page.request.get('/api/progress', { headers: { authorization: `Bearer ${token}` } })
  expect((await progress.json()).completions).toEqual([])
})

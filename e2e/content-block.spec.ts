import { expect, test } from '@playwright/test'

for (const viewport of [{ width: 360, height: 800 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
  test(`short content fills the viewport and footer follows on scroll at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/alphabet')
    await expect(page.locator('.session-pill').first()).toHaveText('Phiên khách')
    await expect(page.getByRole('heading', { level: 1, name: 'Bảng chữ cái Hangeul' })).toBeVisible()
    const paper = page.locator('.content-block')
    const footer = page.getByRole('contentinfo', { name: 'Thông tin Haru' })
    const paperBox = await paper.boundingBox()
    const footerBox = await footer.boundingBox()
    expect(paperBox).not.toBeNull()
    expect(footerBox).not.toBeNull()
    expect(paperBox!.height).toBeGreaterThanOrEqual(viewport.height - (viewport.width >= 1024 ? 32 : 68))
    expect(footerBox!.y).toBeGreaterThanOrEqual(viewport.height - 1)
    await footer.scrollIntoViewIfNeeded()
    await expect(footer).toBeInViewport()
  })
}

test('the shared paper layout applies to every main route', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const route of ['/', '/learn', '/learn/hangeul/nguyen-am-co-ban', '/alphabet', '/vocab', '/grammar', '/grammar/so-cap-1', '/textbook/so-cap-1', '/review', '/dictionary', '/account', '/coming/ai']) {
    await page.goto(route)
    await expect(page.locator('.session-pill').first()).toHaveText('Phiên khách')
    const paper = page.locator('.content-block')
    await expect(paper).toBeVisible()
    expect((await paper.boundingBox())!.height, route).toBeGreaterThanOrEqual(868)
    expect((await page.getByRole('contentinfo', { name: 'Thông tin Haru' }).boundingBox())!.y, route).toBeGreaterThanOrEqual(899)
    await expect(page.locator('main h1')).toBeVisible()
    const paperBox = await paper.boundingBox()
    const mainBox = await page.locator('main').boundingBox()
    const footerBox = await page.getByRole('contentinfo', { name: 'Thông tin Haru' }).boundingBox()
    expect(paperBox!.y + paperBox!.height, route).toBeGreaterThanOrEqual(mainBox!.y + mainBox!.height - 1)
    expect(footerBox!.y, route).toBeGreaterThanOrEqual(paperBox!.y + paperBox!.height)
  }
})

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('compact shelf, matching accent paper, motion control and reduced motion', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.session-pill').first()).toHaveText('Phiên khách')
  const shelf=page.getByRole('list',{name:'Sáu quyển Tiếng Hàn tổng hợp'})
  await expect(shelf.getByRole('listitem')).toHaveCount(6)
  await expect(page.locator('.stage-grid')).toHaveCount(0)
  await expect(page.locator('.home-shortcuts,.motion-toggle')).toHaveCount(0)
  await expect(page.locator('.home-orbit').first()).toHaveCSS('animation-iteration-count','1')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('.home-orbit').first()).toHaveCSS('animation-name','none')
  await page.emulateMedia({reducedMotion:'no-preference'})
  const originalPaper=await page.locator('.content-block').evaluate(el=>getComputedStyle(el).backgroundColor)
  await page.getByRole('button',{name:'Cài đặt học tập',exact:true}).filter({visible:true}).first().click()
  const dialog=page.getByRole('dialog',{name:'Cài đặt học tập'})
  await dialog.getByRole('button',{name:'Cam',exact:true}).click()
  await dialog.getByRole('button',{name:'Lưu cài đặt'}).click()
  await expect(dialog.getByRole('status')).toContainText('Đã lưu')
  await page.keyboard.press('Escape')
  expect(await page.locator('.content-block').evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(originalPaper)
  await expect(page.locator('html')).toHaveAttribute('data-accent','orange')
  for(const width of [360,768,1440]) {
    await page.setViewportSize({width,height:900})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([])
    if(width===1440) {
      const box=await shelf.boundingBox()
      expect(box!.y).toBeLessThan(500)
      await page.screenshot({path:test.info().outputPath('home-orange.png')})
    }
  }
  await shelf.getByRole('link').first().click()
  await expect(page).toHaveURL(/textbook\/so-cap-1/)
})

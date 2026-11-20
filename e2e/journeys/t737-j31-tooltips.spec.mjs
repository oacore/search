// T-737 (41 H; J31, V29): the tooltips by touch, as the app behaves today (the design Popover on Tippy until
// 7.2.DU-11, the DU-11 unit on antd Popover since, with Tippy's behaviour):
//   - 375x812 with `hasTouch` and `isMobile` (41 §2.6 Touch row): a tap on the "Download from data provider"
//     button of a works page that has no full text link shows its tooltip, one popover root whose text is the
//     tooltip and whose id the button's aria-describedby names;
//   - the tooltip stays after the tap (with touch input the press on the button does not hide it), and a tap on
//     the page outside it hides it and takes the button's aria-describedby away;
//   - neither tap navigates.
// V29 (T-801) holds the pixels of the same tooltips at 1440 by hover and focus.
import { test, expect, open, setFixedTime } from '../lib/P1-07/page.mjs'

test.use({ cookieState: 'essential', actionTimeout: 60000 })
test.describe.configure({ timeout: 600000 })

const MOBILE = { width: 375, height: 812 }
const TIP = '[data-tippy-root]'
const NO_FULLTEXT = "We don't have a full text link from this data provider"

// two animation frames: a hide that Tippy schedules for the next frame has run
const frames = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )
  )

test.describe('T-737 @P2 J31 tooltips, touch 375x812', () => {
  test.use({ viewport: MOBILE, hasTouch: true, isMobile: true })

  test('T-737 @P2 touch: a tap shows the "Download from data provider" tooltip and it stays; a tap outside hides it; no navigation', async ({
    page,
  }) => {
    await setFixedTime(page)
    await open(page, '/works/1001/')
    const url = page.url()
    const tip = page.locator(TIP)
    const button = page.locator('[class*="disabled-button"]').first()
    await button.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(tip).toHaveCount(0)
    await button.tap()
    await expect(tip).toHaveCount(1)
    await expect(tip).toHaveText(NO_FULLTEXT)
    await expect(tip).toBeVisible()
    const id = await tip.getAttribute('id')
    expect(id).toMatch(/^tippy-\d+$/)
    expect(await button.getAttribute('aria-describedby')).toBe(id)
    await frames(page)
    await expect(tip).toHaveCount(1)
    // a tap on the page's left edge, outside the button and the tooltip
    const box = await button.boundingBox()
    await page.touchscreen.tap(2, Math.round(box.y + box.height / 2))
    await expect(tip).toHaveCount(0)
    expect(await button.getAttribute('aria-describedby')).toBeNull()
    expect(page.url()).toBe(url)
  })
})

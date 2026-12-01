// T-801 c1 (41 I; R-074, R-086, R-087), the pre-hydration captures phase 7 needs (80 §1 PR 1): the first paint of
// every page type whose server markup will hold antd units (Button, Link, Card, DataProviderLogo, Spin, the
// header search Select, the TextField forms), before any app script runs. With antd mounted, this paint is styled
// only by the <style data-antd-ssr> block of pages/_document (CS-AN-1 part 2); after hydration the cssinjs
// runtime takes over, so a style that only the runtime writes shows here and nowhere else. V1-pre (search) is in
// t801-search.spec.mjs; these are V8 works 1001, V9 output 2001, V13 /outputs/update/, V14 /data-providers/,
// V15 provider 86 and V16 404 at the M widths. As V1-pre: JavaScript enabled, the app scripts answered with an
// empty script (no hydration, no router), fixed clock, cookie state `essential`, pixel-exact against this
// machine's host baseline (owner notes §1), no masks.
import { test, expect } from '../lib/P0-18/harness-gaps.mjs'
import {
  M,
  visit,
  prepare,
  shots,
  expectGuard,
  TEST_TIMEOUT,
} from '../lib/P0-18/capture.mjs'
import { emptyAppScripts } from '../lib/P0-17/ready.mjs'

test.use({ cookieState: 'essential' })
test.setTimeout(TEST_TIMEOUT)

const STATES = [
  { id: 'V8-pre-works-1001', url: '/works/1001/' },
  { id: 'V9-pre-outputs-2001', url: '/outputs/2001/' },
  { id: 'V13-pre-update', url: '/outputs/update/' },
  { id: 'V14-pre-dps', url: '/data-providers/' },
  { id: 'V15-pre-provider-86', url: '/data-providers/86/' },
  { id: 'V16-pre-404', url: '/works/', status: 404 },
]

test.describe('pre-hydration', () => {
  for (const st of STATES)
    for (const w of M)
      test(`T-801 c1 @P0 ${st.id} ${w} chromium`, async ({ page }) => {
        // the 404 document itself is a failed resource for Chromium: one console error
        if (st.status === 404) expectGuard('console')
        await emptyAppScripts(page)
        const t = await visit(page, st.url, w, {
          status: st.status || 200,
          hydrate: false,
        })
        // no app script ran: Next's router does not exist
        expect(
          await page.evaluate(() => Boolean(window.next && window.next.router))
        ).toBe(false)
        await prepare(page, t, { loaders: false })
        const s = shots(page)
        await s.take(`${st.id}-${w}`)
        s.done()
      })
})

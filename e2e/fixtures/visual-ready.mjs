// Capture readiness for pixel tests (40 §5): reduced motion, fonts loaded, loaders gone, lazy images loaded,
// map tiles loaded, Leaflet maps settled on their container size, the sprite served (200 image/svg+xml) and a
// <use> rendered with a non-zero box.
// Screenshot options (animations disabled, caret hidden) are applied by pixel-exact.mjs.
import { expect } from '@playwright/test'

export const LOADER_SELECTORS = [
  '[class*="loading-bar-"]',
  '[class*="styles-spinner-"]',
  '[class*="loading-block"]',
  '[class*="loading-box"]',
]

export async function spriteCheck(page) {
  const res = await page.request.get('/static/search/icons.svg')
  const type = res.headers()['content-type'] || ''
  return {
    status: res.status(),
    contentType: type,
    ok: res.status() === 200 && type.startsWith('image/svg+xml'),
  }
}

export async function useBox(page) {
  return page.evaluate(() => {
    const uses = [...document.querySelectorAll('svg use')]
    const boxes = uses.map((u) => {
      const b = u.getBBox()
      return {
        href: u.getAttribute('href') || u.getAttribute('xlink:href'),
        width: b.width,
        height: b.height,
      }
    })
    return {
      count: uses.length,
      nonZero: boxes.filter((b) => b.width > 0 && b.height > 0).length,
      // the <use> elements whose <svg> is laid out (display not none up the tree)
      rendered: uses.filter((u) => {
        const svg = u.ownerSVGElement
        return Boolean(svg && svg.getClientRects().length)
      }).length,
      first: boxes[0] || null,
    }
  })
}

// Routes whose page lays out no sprite icon since the header comes from @oacore/core-ui/site: core-ui's Header
// draws its logo, search and menu icons as inline SVG, so these pages (500, 404, error card, the update form, the
// index page) have no <use> of their own. The pages of T-721's NO_SPRITE (e2e/journeys/t721-asset-4xx.spec.mjs)
// plus the 404 at /works/ (T-801 V16, V16-pre, V23-none), as pathname + search of the page URL.
export const NO_SPRITE_ROUTES = new Set([
  '/search/?q=__status500',
  '/outputs/update/',
  '/static/search',
  '/static/search/',
  '/search/?q=x&page=0',
  '/',
  '/error-card/',
  '/search/foo/',
  '/works/',
  '/outputs/2103/',
])

const routeOf = (url) => {
  const u = new URL(url)
  return `${u.pathname}${u.search}`
}

// the sprite readiness polls: > 0 once a laid-out sprite icon has a non-zero box. Only on a NO_SPRITE_ROUTES page,
// and only while it lays out no <use> at all, is the wait skipped; every other page waits for its icons as before.
export async function spriteIconsDrawn(page) {
  const b = await useBox(page)
  if (b.rendered === 0 && NO_SPRITE_ROUTES.has(routeOf(page.url()))) return 1
  return b.nonZero
}

// the message of a sprite poll that timed out: the route and the counts, so a page that lost its icons is named
const spriteMessage = (page) =>
  `a <use> with a non-zero getBBox() on ${routeOf(page.url())} (not in NO_SPRITE_ROUTES)`

export async function expectSpriteIconsDrawn(page) {
  await expect
    .poll(() => spriteIconsDrawn(page), { message: spriteMessage(page) })
    .toBeGreaterThan(0)
}

// An <img loading="lazy"> far below the fold stays incomplete until the page is scrolled near it, so "every
// image complete" would never hold (a provider page at 375 px has a thumbnail 4,000 px down). Bring each
// unloaded lazy image into view once, wait for it to load or fail (bounded), and put the scroll position
// back where it was.
export async function loadLazyImages(page) {
  const pending = await page.evaluate(
    () =>
      [...document.images].filter((i) => i.loading === 'lazy' && !i.complete)
        .length
  )
  if (!pending) return 0
  await page.evaluate(async () => {
    const { scrollX, scrollY } = window
    for (const img of [...document.images]) {
      if (img.loading !== 'lazy' || img.complete) continue
      img.scrollIntoView({ block: 'center' })
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 20000)
        const done = () => {
          clearTimeout(timer)
          resolve()
        }
        if (img.complete) done()
        else {
          img.addEventListener('load', done, { once: true })
          img.addEventListener('error', done, { once: true })
        }
      })
    }
    window.scrollTo(scrollX, scrollY)
  })
  return pending
}

// Leaflet measures its container only when the window fires `resize` (its handler calls invalidateSize in the
// next frame and fires `moveend` 200 ms later). A layout change without a resize (a modal that locks the body
// scroll, a column that changes width) leaves a map on its old size, and the resize events that a full-page
// capture fires then pan it by the size difference in a frame that comes before or after the pixels are taken
// (seen on /outputs/2001/ at 768 px behind the report success modal: the marker 8 px off in 1 of ~500
// captures). One resize event before the capture lets the map catch up with the app's own handler and the
// page's real size, so the capture's resize events find nothing to change. Pages without a map are untouched.
export async function settleMaps(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        if (!document.querySelector('.leaflet-container')) {
          resolve(false)
          return
        }
        window.dispatchEvent(new Event('resize'))
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(() => resolve(true), 250))
        )
      })
  )
}

// loaders: false skips "no loader is present" for a state whose subject is a loader; lazy: false skips
// loadLazyImages; maps: false skips settleMaps
export async function visualReady(
  page,
  {
    requireUse = true,
    tiles = true,
    loaders = true,
    lazy = true,
    maps = true,
  } = {}
) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForLoadState('load')
  await page.evaluate(() =>
    document.fonts.ready.then(() => document.fonts.status)
  )
  if (loaders)
    for (const sel of LOADER_SELECTORS)
      await expect(page.locator(sel)).toHaveCount(0)
  if (lazy) await loadLazyImages(page)
  const tilesLoaded = () =>
    page.waitForFunction(() =>
      [...document.images]
        .filter((i) => /tile\.openstreetmap\.org/.test(i.currentSrc || i.src))
        .every((i) => i.complete && i.naturalWidth > 0)
    )
  if (tiles) await tilesLoaded()
  // a map that moved may have asked for new tiles
  if (maps && (await settleMaps(page)) && tiles) await tilesLoaded()
  const sprite = await spriteCheck(page)
  expect(sprite, 'sprite /static/search/icons.svg').toMatchObject({
    status: 200,
    ok: true,
  })
  if (requireUse) await expectSpriteIconsDrawn(page)
  // images settled
  await page.waitForFunction(() =>
    [...document.images].every((i) => i.complete)
  )
  return { sprite, use: await useBox(page) }
}

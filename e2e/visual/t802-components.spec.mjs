// T-802 (41 I; R-024, R-025, R-074, R-075, R-087; Q-047, Q-068, Q-072, Q-090): component visuals. Every
// design-unit state of the harness page (test/harness-pages/[state].jsx, built only into the harness
// variant: `npm run build:parity -- --variant harness`, served by `npm run e2e:up -- --run <id> --variant
// harness`; never in the parity build, T-011 c3) is captured pixel-exact (e2e/fixtures/pixel-exact.mjs).
// c1 the harness build serves the states with IMPL=antd (the app's ports and antd units; app env `IMPL`
//    unset or antd, and so this spec's env `IMPL`) and only through the allow-all proxy;
// c2 each state equals the package capture at 0 px: the copy (W0.5, W5), each port (7.1) and each antd
//    unit (7.2) were compared with the same files. The captures were recorded with IMPL=design (the
//    installed package) and are frozen since 7.F, which retired the package run (80 §5 item 1): nothing
//    records them. Since 2026-11-24, 67 of the 76 files are IMPL=antd captures on macOS 27.2.1 (written
//    with --update-snapshots=all after the OS update; the antd output equalled the package captures at 0 px
//    on the previous macOS), docs/upgrade/records/phase7-lean.md §7;
// c3 the DU-08 edge states: 0, 1, 11 options, a long option, an empty query (menu open, both widths).
// DU-09 since 7.1.12: the client build resolves the vendored header.js to the port (next.config.js), so
// the package captures du-09-bar-* were taken with the port's code on the client; DU-09's evidence is the
// frozen 7.0 captures (c2) and T-417 c1.
// Site chrome from @oacore/core-ui/site (2026-11-27): the header, footer and cookie bar of every state are
// core-ui's (shared with the about site), so the captures that show them (the du-09-*, du-17-* and du-18-*
// states, every viewport capture, and the unit captures that start under the header, whose sub-pixel height
// changed: 51.78 px at 1440, 50.31 px at 375 with the search bar) were re-recorded with --update-snapshots=all;
// the units themselves are unchanged (docs/upgrade/records/phase7-lean.md section 9).
// CASCADE (7.2, antd's CSS in old browsers; records/7.2.md): `nolayer` deletes every @layer block and
// statement, as the .browserslistrc versions without cascade layers drop them; `nowhere` also deletes every
// style rule with a :where() selector, as the versions without :where() drop it. Unset, nothing is deleted.
// The rules go before the page uses them, so whatever antd measures or positions in script (popup
// alignment, scroll lock, motion) runs without them as in those browsers: the CSS responses are rewritten
// (routeAssets) and an init script strips every <style> synchronously when it is attached or its text set
// (a MutationObserver covers the parser's). Before the shot a sweep of all sheets must find nothing left.
// c4 is the known answer of the emulation (a probe page: a parser, a linked, an attached and a rewritten
// <style>, each with a layered, a :where() and a plain rule). Each antd unit is 0 px under both.
// CONTENTS (7.2.DU-21, the .browserslistrc versions without display: contents: bb 7, bb 10, ie_mob 10 and 11):
// `none` removes the inline display: contents of every antd root (`.ant-spin`, and `.ant-avatar` from 7.2.DU-13,
// the popover's root, container and content from 7.2.DU-11, the modal's root, wrapper, panel, container and body
// from 7.2.DU-06, the DU-21 spinner in the TextField's progress addon from 7.2.DU-07)
// before the shot, as those browsers drop it, so the unit's fallback (components/common/progress-spinner/
// progress-spinner.css, shared by DU-21 and DU-13) lays it out;
// `bare` (the known negative) also removes the root's non-antd class tokens, so the root is a plain block box
// and the shot must differ. Combine with CASCADE=nowhere for the browsers that also lack :where(); all four
// do, so for DU-13 (whose Avatar rules size and clip the root once it is a box) only that combination is real.
// Runtime sheets (80 per-PR item 1): once styles/global/antd/extract-paths.json lists any path, the page
// holds no antd component <style> after a state is opened (only the css-var sheets, data-token-hash): an
// extracted (unlayered) rule would beat a runtime one in @layer antd whatever the specificity.
// The harness page path is not a gateway route, so pages load through the allow-all proxy; their assets
// (assetPrefix /static/search) are fetched through the gateway, which maps /static/search/* to the app's
// /* exactly as in production (kube/prod/httproute.yaml).
import fs from 'node:fs'

import postcss from 'postcss'

import { test, expect, setFixedTime } from '../fixtures/guard.mjs'
import { expectPixelExact } from '../fixtures/pixel-exact.mjs'
import { spriteCheck, useBox } from '../fixtures/visual-ready.mjs'

// the one implementation left (7.F): the package run (IMPL=design) is retired
const IMPL = 'antd'
if ((process.env.IMPL || IMPL) !== IMPL)
  throw new Error(`T-802: unknown IMPL ${process.env.IMPL} (only ${IMPL})`)
const CASCADE = process.env.CASCADE || ''
if (!['', 'nolayer', 'nowhere'].includes(CASCADE))
  throw new Error(`T-802: unknown CASCADE ${CASCADE}`)
const CONTENTS = process.env.CONTENTS || ''
if (!['', 'none', 'bare'].includes(CONTENTS))
  throw new Error(`T-802: unknown CONTENTS ${CONTENTS}`)
const EXTRACTED = Object.keys(
  JSON.parse(
    fs.readFileSync(
      new URL('../../styles/global/antd/extract-paths.json', import.meta.url),
      'utf8'
    )
  )
).length
const HEIGHTS = { 1440: 900, 375: 812 }
const LONG_OPTION =
  'A very long suggestion that is much wider than the input of the select and has to wrap or overflow somewhere in the menu'

// one capture: state id, file name, what is captured, the user action before it, the widths
const C = (id, opts = {}) => ({
  id,
  name: id,
  target: 'unit',
  widths: [1440],
  cookie: 'essential',
  ...opts,
})
const BOTH = [1440, 375]

const CAPTURES = [
  C('du-02-icons', { use: 30 }),
  C('du-03-variants'),
  C('du-03-as-link'),
  C('du-03-disabled'),
  C('du-03-focused', { action: 'focus-button' }),
  C('du-04-statics'),
  C('du-04-outlined-tags'),
  C('du-04-tag-a'),
  C('du-05-links', { use: 1 }),
  C('du-06-auto-close', { target: 'viewport', widths: BOTH }),
  C('du-06-hide-manually', { target: 'viewport', widths: BOTH }),
  C('du-07-form-label'),
  C('du-07-form-addons'),
  C('du-07-form-controls'),
  C('du-07-text-fields'),
  // 3: the state's own icons; the header's sprite logo no longer counts (core-ui's Header draws inline SVG).
  // AD-911 (draft, owner sign-off pending: docs/upgrade/records/site-chrome-ad-drafts.yml)
  C('du-07-text-field-status', { use: 3 }),
  C('du-07-text-field-focused', { action: 'focus-textbox' }),
  C('du-08-options-icons', { action: 'focus-combobox', target: 'viewport' }),
  C('du-08-pure'),
  C('du-08-0-options', {
    action: 'focus-combobox',
    target: 'viewport',
    widths: BOTH,
    edge: { options: 0, value: 'zz' },
  }),
  C('du-08-1-option', {
    action: 'focus-combobox',
    target: 'viewport',
    widths: BOTH,
    edge: { options: 1, value: 'O' },
  }),
  C('du-08-11-options', {
    action: 'focus-combobox',
    target: 'viewport',
    widths: BOTH,
    edge: { options: 11, value: 'O' },
  }),
  C('du-08-long-option', {
    action: 'focus-combobox',
    target: 'viewport',
    widths: BOTH,
    edge: { options: 1, value: 'A', text: LONG_OPTION },
  }),
  C('du-08-empty-query', {
    action: 'focus-combobox',
    target: 'viewport',
    widths: BOTH,
    edge: { options: 3, value: '' },
  }),
  C('du-09-header', { target: 'banner', widths: BOTH }),
  C('du-09-header', {
    name: 'du-09-header-menu',
    action: 'open-services',
    target: 'viewport',
  }),
  C('du-09-bar-hidden', { target: 'banner', widths: BOTH }),
  C('du-09-bar-shown', { target: 'banner', widths: BOTH }),
  C('du-09-bar-shown', {
    name: 'du-09-bar-suggestions',
    action: 'type-o',
    target: 'viewport',
  }),
  C('du-09-bar-advanced', { target: 'banner' }),
  C('du-09-bar-advanced', {
    name: 'du-09-bar-advanced-open',
    action: 'open-advanced',
    target: 'viewport',
  }),
  C('du-11-hover', { action: 'hover-download', target: 'viewport' }),
  C('du-11-click', { action: 'click-top-start', target: 'viewport' }),
  C('du-11-visible', { action: 'tippy-shown', target: 'viewport' }),
  C('du-12-items'),
  C('du-13-sizes', { use: 3 }),
  C('du-13-images', { logos: 5 }),
  C('du-13-no-default'),
  C('du-14-default'),
  C('du-14-fixed', { target: 'viewport' }),
  C('du-15-icon-items', { widths: BOTH }),
  C('du-15-no-icon', { widths: BOTH }),
  C('du-16-loading'),
  C('du-16-regular', { logos: 2 }),
  C('du-16-redirect-no-logo'),
  C('du-16-metadata-only'),
  C('du-17-popup', { target: 'popup', cookie: 'absent', widths: BOTH }),
  C('du-18-footer', { target: 'contentinfo', widths: BOTH }),
  C('du-19-styleguide'),
  C('du-19-app-props'),
  C('du-20-text'),
  C('du-20-math'),
  C('du-20-break-line'),
  C('du-21-indeterminate'),
  C('du-21-determinate'),
  C('du-21-value-of-max'),
  C('du-21-loading-box'),
  C('du-22-four-items'),
  C('du-22-six-items'),
  C('du-22-six-items', { name: 'du-22-expanded', action: 'focus-more' }),
]

// every state the page defines, in the page's order
const STATE_IDS = [...new Set(CAPTURES.map((c) => c.id))]

// Declared guard entries, per React major.minor and state (owner, 2026-11-03, jump 3 batch W6a, W6A-D (a)).
// du-04-tag-a renders the design Card with tag="a" around an anchor (Q-072; the app renders it no more since
// CS-ESC-1). On React 18.3 the parser's split makes hydration fail (#418 twice, then #423), and the three
// Sentry reports of those errors are refused by the CSP (Q-096); the pixels still equal the package capture.
// The guard's guard-expect lifts a whole channel, so the state's test asserts each declared channel exactly,
// as a multiset (the report requests may interleave). Any other entry on these channels, any entry on another
// channel, any entry on another state and any entry on another React version still fail.
const REACT = JSON.parse(
  fs.readFileSync(
    new URL('../../node_modules/react/package.json', import.meta.url),
    'utf8'
  )
)
  .version.split('.')
  .slice(0, 2)
  .join('.')
const REACT_ERROR = (n) =>
  `Minified React error #${n}; visit https://react.dev/errors/${n} for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`
const REACT19_ERROR = (n, ...args) => {
  const query = args.map((a) => `args[]=${a}`).join('&')
  return REACT_ERROR(n).replace(`errors/${n} `, `errors/${n}?${query} `)
}
const SENTRY_ENVELOPE =
  'https://o0.ingest.sentry.io/api/0/envelope/?sentry_version=7&sentry_key=public&sentry_client=sentry.javascript.nextjs%2F11.16.0'
const CONNECT_SRC =
  "connect-src 'self' *.core.ac.uk core.ac.uk sentry.io *.google-analytics.com *.doubleclick.net *.googletagmanager.com *.cloudflareinsights.com *.logrocket.com *.lgrckt-in.com *.logr-in.com"
const SENTRY_REFUSED = [
  `Connecting to '${SENTRY_ENVELOPE}' violates the following Content Security Policy directive: "${CONNECT_SRC}". The action has been blocked.`,
  `Fetch API cannot load ${SENTRY_ENVELOPE}. Refused to connect because it violates the document's Content Security Policy.`,
]
const times = (n, list) => Array.from({ length: n }, () => list).flat()
const DECLARED = {
  18.3: {
    'du-04-tag-a': {
      'pageerror': [REACT_ERROR(418), REACT_ERROR(418), REACT_ERROR(423)],
      'window-error': [418, 418, 423].map(
        (n) => `Uncaught Error: ${REACT_ERROR(n)}`
      ),
      'console': times(3, SENTRY_REFUSED),
      'csp': times(3, [`connect-src ${SENTRY_ENVELOPE}`]),
    },
  },
  // React 19.3 (W81): the same failed hydration, reported once as #418 with
  // its arguments in the URL, and one refused Sentry report
  19.3: {
    'du-04-tag-a': {
      'pageerror': [REACT19_ERROR(418, 'HTML', '')],
      'window-error': [`Uncaught Error: ${REACT19_ERROR(418, 'HTML', '')}`],
      'console': SENTRY_REFUSED,
      'csp': [`connect-src ${SENTRY_ENVELOPE}`],
    },
  },
}
// what the guard logged on each declared channel, sorted
const CHANNELS = {
  'pageerror': (log) => log.pageErrors.map((e) => e.message),
  'window-error': (log) => log.windowErrors.map((e) => e.message),
  'console': (log) => log.consoleErrors.map((e) => e.text),
  'csp': (log) => log.csp.map((v) => `${v.effectiveDirective} ${v.blockedURI}`),
}
const declaredOf = (id) => (DECLARED[REACT] || {})[id] || null
const logged = (log, declared) =>
  Object.fromEntries(
    Object.keys(declared).map((kind) => [kind, CHANNELS[kind](log).sort()])
  )
// the reports arrive after hydration: the logged entries equal the declared ones on 3 polls in a row (500 ms
// apart), so an entry that comes later than the first match still fails
async function expectDeclared(guardLog, declared) {
  const want = Object.fromEntries(
    Object.entries(declared).map(([kind, list]) => [kind, [...list].sort()])
  )
  let same = 0
  await expect
    .poll(
      () => {
        same =
          JSON.stringify(logged(guardLog, declared)) === JSON.stringify(want)
            ? same + 1
            : 0
        return same
      },
      {
        message: 'the declared guard entries, exactly',
        intervals: [500],
        timeout: 15000,
      }
    )
    .toBeGreaterThanOrEqual(3)
  expect(logged(guardLog, declared)).toEqual(want)
}

const harnessURL = (p2Env, state) =>
  new URL(`/__du-harness/${state}/`, p2Env.allowURL).href

// assets of a page on the allow-all origin go through the gateway (see the header comment)
async function routeAssets(page, p2Env) {
  const allow = new URL(p2Env.allowURL).origin
  await page.route(
    (url) => url.origin === allow && url.pathname.startsWith('/static/search/'),
    async (route) => {
      const u = new URL(route.request().url())
      const response = await route.fetch({
        url: new URL(`${u.pathname}${u.search}`, p2Env.baseURL).href,
      })
      if (
        CASCADE &&
        /^text\/css/.test(response.headers()['content-type'] || '')
      ) {
        await fulfillCss(route, response, await response.text())
        return
      }
      await route.fulfill({ response })
    }
  )
}

// CASCADE in a CSS text: the rules the old browser drops, removed (as the in-page strip below)
const stripCss = (text) => {
  const root = postcss.parse(text)
  let n = 0
  root.walkAtRules('layer', (rule) => {
    rule.remove()
    n += 1
  })
  if (CASCADE === 'nowhere')
    root.walkRules((rule) => {
      if (rule.selector.includes(':where(')) {
        rule.remove()
        n += 1
      }
    })
  return { css: root.toString(), n }
}
const cssDeleted = { n: 0 }
async function fulfillCss(route, response, text) {
  const { css, n } = stripCss(text)
  cssDeleted.n += n
  const headers = { ...response.headers() }
  delete headers['content-length']
  delete headers['content-encoding']
  await route.fulfill({ response, headers, body: css })
}

// CASCADE in the page: every <style> is stripped when attached or when its text is set, before any script
// that follows can measure; parser-inserted ones through the observer (before the next script runs)
const installCascade = async (page) => {
  if (!CASCADE) return
  cssDeleted.n = 0
  await page.addInitScript((mode) => {
    const count = { n: 0 }
    window.__t802Cascade = count
    const strip = (owner) => {
      const rules = owner.cssRules
      for (let i = rules.length - 1; i >= 0; i -= 1) {
        const rule = rules[i]
        const layer =
          (typeof CSSLayerBlockRule !== 'undefined' &&
            rule instanceof CSSLayerBlockRule) ||
          (typeof CSSLayerStatementRule !== 'undefined' &&
            rule instanceof CSSLayerStatementRule)
        const where =
          mode === 'nowhere' &&
          rule instanceof CSSStyleRule &&
          rule.selectorText.includes(':where(')
        if (layer || where) {
          owner.deleteRule(i)
          count.n += 1
        } else if (rule.cssRules) strip(rule)
      }
    }
    const stripStyle = (el) => {
      if (el instanceof HTMLStyleElement && el.sheet) strip(el.sheet)
    }
    const stripTree = (node) => {
      if (!(node instanceof Node)) return
      if (node instanceof HTMLStyleElement) stripStyle(node)
      else if (node.querySelectorAll)
        node.querySelectorAll('style').forEach(stripStyle)
    }
    const after = (proto, name) => {
      const original = proto[name]
      proto[name] = function wrapped(...args) {
        const result = original.apply(this, args)
        args.forEach(stripTree)
        stripStyle(this)
        return result
      }
    }
    ;['appendChild', 'insertBefore', 'replaceChild'].forEach((n) =>
      after(Node.prototype, n)
    )
    ;['append', 'prepend', 'before', 'after', 'replaceWith'].forEach((n) =>
      after(Element.prototype, n)
    )
    const setter = (proto, name) => {
      const d = Object.getOwnPropertyDescriptor(proto, name)
      Object.defineProperty(proto, name, {
        ...d,
        set(value) {
          d.set.call(this, value)
          stripTree(this)
        },
      })
    }
    setter(Element.prototype, 'innerHTML')
    setter(Node.prototype, 'textContent')
    new MutationObserver((records) =>
      records.forEach((r) => {
        stripStyle(r.target.parentNode)
        stripStyle(r.target)
        r.addedNodes.forEach(stripTree)
      })
    ).observe(document, { childList: true, subtree: true, characterData: true })
  }, CASCADE)
}

async function openState(page, p2Env, capture, width) {
  await page.setViewportSize({ width, height: HEIGHTS[width] })
  await setFixedTime(page)
  await installCascade(page)
  await routeAssets(page, p2Env)
  const res = await page.goto(harnessURL(p2Env, capture.id))
  expect(res.status(), `${capture.id} status`).toBe(200)
  // hydrated: the page's effect has run
  const root = page.locator(`[data-du-state="${capture.id}"]`)
  await expect(root).toHaveAttribute('data-du-ready', 'true')
  await expect(root).toHaveAttribute('data-du-impl', IMPL)
  await page.waitForLoadState('load')
  await page.evaluate(() =>
    document.fonts.ready.then(() => document.fonts.status)
  )
  const sprite = await spriteCheck(page)
  expect(sprite, 'sprite /static/search/icons.svg').toMatchObject({
    status: 200,
    ok: true,
  })
  if (capture.use)
    await expect
      .poll(async () => (await useBox(page)).nonZero, {
        message: 'icons drawn (a <use> with a non-zero box)',
      })
      .toBeGreaterThanOrEqual(capture.use)
  if (capture.logos)
    await expect(
      page.locator('img[src^="https://api.core.ac.uk/data-providers/"]')
    ).toHaveCount(capture.logos)
  await page.waitForFunction(() =>
    [...document.images].every((i) => i.complete)
  )
  return root
}

const tippy = (page) => page.locator('[data-tippy-root]')

async function act(page, capture) {
  const main = page.getByRole('main')
  switch (capture.action) {
    case undefined:
      return
    case 'focus-button':
      await main.getByRole('button', { name: 'Focused' }).focus()
      return
    case 'focus-textbox':
      await main.getByRole('textbox', { name: 'Full name' }).focus()
      await expect(
        main.getByRole('textbox', { name: 'Full name' })
      ).toBeFocused()
      return
    case 'focus-combobox': {
      const box = main.getByRole('combobox')
      await box.focus()
      await expect(box).toBeFocused()
      await expect(
        main.getByRole('listbox', { includeHidden: true })
      ).toHaveClass(/select-show-/)
      return
    }
    case 'open-services': {
      const services = page.getByRole('button', { name: 'Services' })
      await services.click()
      await expect(services).toHaveAttribute('aria-expanded', 'true')
      return
    }
    case 'type-o': {
      const banner = page.getByRole('banner')
      const box = banner.getByRole('combobox')
      // the label overlays the input (Q-083): the pointer lands on the label, which focuses the input
      await banner.locator('label[for="select-app-bar-search"]').click()
      await expect(box).toBeFocused()
      await page.keyboard.type('o')
      await expect(box).toHaveValue('o')
      await expect(page.getByRole('banner').getByRole('option')).toHaveCount(3)
      return
    }
    case 'open-advanced': {
      await page.getByRole('banner').getByText('How to search?').click()
      await expect(
        page.getByText('To refine your searches you can use:')
      ).toBeVisible()
      return
    }
    case 'hover-download':
      await main.getByRole('button', { name: 'Download' }).hover()
      await expect(tippy(page)).toBeVisible()
      return
    case 'click-top-start':
      await main.getByRole('button', { name: 'top-start' }).click()
      await expect(tippy(page)).toBeVisible()
      return
    case 'tippy-shown':
      await expect(tippy(page)).toBeVisible()
      return
    case 'focus-more': {
      await main.getByTitle('Show more').focus()
      await expect(main.getByRole('link', { name: 'Orange' })).toBeFocused()
      return
    }
    default:
      throw new Error(`T-802: unknown action ${capture.action}`)
  }
}

function targetOf(page, root, capture) {
  if (capture.target === 'unit') return root
  if (capture.target === 'banner') return page.getByRole('banner')
  if (capture.target === 'contentinfo') return page.getByRole('contentinfo')
  if (capture.target === 'popup') return page.locator('#cookies-popup')
  if (capture.target === 'viewport') return page
  throw new Error(`T-802: unknown target ${capture.target}`)
}

// Transitions that the last action started (focus, open) run to their end state before the shot. The
// placeholder of a focused field transitions `transform` and `opacity` (0.15 s) on the ::placeholder
// pseudo-element, which `animations: 'disabled'` does not fast-forward, so the shot showed it mid-transition
// in some runs (du-07-text-field-focused, du-08-options-icons). Settled = the computed placeholder style of
// every field is the same on two polls 250 ms apart; finite Web Animations are awaited as well, infinite
// ones are left alone.
const settleAnimations = async (page) => {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => Number.isFinite(a.effect.getComputedTiming().endTime))
        .map((a) => a.finished.catch(() => null))
    )
  )
  let last = null
  await expect
    .poll(
      async () => {
        const now = await page.evaluate(() =>
          [...document.querySelectorAll('input, textarea')]
            .map((el) => {
              const style = getComputedStyle(el, '::placeholder')
              return `${style.opacity}|${style.transform}`
            })
            .join(';')
        )
        const stable = now === last
        last = now
        return stable
      },
      { message: 'placeholder transitions settled', intervals: [250] }
    )
    .toBe(true)
}

// before the shot: a sweep of every sheet finds no rule an old browser of .browserslistrc would not have
// (the load-time strip got them all); the counts of the load-time strip go to an annotation
const expectCascade = async (page) => {
  if (!CASCADE) return
  const { left, style } = await page.evaluate((mode) => {
    let n = 0
    const visit = (owner) => {
      for (const rule of owner.cssRules) {
        const layer =
          (typeof CSSLayerBlockRule !== 'undefined' &&
            rule instanceof CSSLayerBlockRule) ||
          (typeof CSSLayerStatementRule !== 'undefined' &&
            rule instanceof CSSLayerStatementRule)
        const where =
          mode === 'nowhere' &&
          rule instanceof CSSStyleRule &&
          rule.selectorText.includes(':where(')
        if (layer || where) n += 1
        else if (rule.cssRules) visit(rule)
      }
    }
    for (const sheet of document.styleSheets) visit(sheet)
    return { left: n, style: window.__t802Cascade.n }
  }, CASCADE)
  test.info().annotations.push({
    type: 'cascade',
    description: `${CASCADE} css ${cssDeleted.n} style ${style}`,
  })
  expect(left, `${CASCADE}: rules left after the load-time strip`).toBe(0)
}

// 80 per-PR item 1: with extracted paths, no antd component <style> at runtime (css-var sheets only)
const expectNoRuntimeSheets = async (page) => {
  if (!EXTRACTED) return
  const sheets = await page.evaluate(() =>
    [...document.querySelectorAll('style[data-css-hash]')]
      .filter((s) => !s.hasAttribute('data-token-hash'))
      .map((s) => s.textContent.trim().slice(0, 80))
  )
  expect(sheets, 'antd component <style> elements at runtime').toEqual([])
}

// CONTENTS: the antd roots lose display: contents (and with `bare` their own class tokens); the count goes to
// an annotation, and a DU-21 state must have had one, a DU-13 state at least one, a DU-11 state
// the open popover's three, a DU-06 state the open modal's five (root, wrapper, panel, container, body), the
// DU-07 status state the progress addon's spinner
const dropContents = async (page, c) => {
  if (!CONTENTS) return
  const n = await page.evaluate((mode) => {
    let k = 0
    for (const el of document.querySelectorAll(
      '.ant-spin, .ant-avatar, .ant-popover, .ant-popover-container, .ant-popover-content, .ant-modal-root, .ant-modal-wrap, .ant-modal, .ant-modal-container, .ant-modal-body'
    )) {
      if (el.style.getPropertyValue('display') !== 'contents') continue
      el.style.removeProperty('display')
      if (mode === 'bare')
        [...el.classList]
          .filter((t) => !t.startsWith('ant-') && !t.startsWith('css-'))
          .forEach((t) => el.classList.remove(t))
      k += 1
    }
    return k
  }, CONTENTS)
  test.info().annotations.push({
    type: 'contents',
    description: `${CONTENTS} ${n}`,
  })
  if (c.id.startsWith('du-21-'))
    expect(n, `${CONTENTS}: antd roots without display: contents`).toBe(1)
  if (c.id.startsWith('du-13-'))
    expect(
      n,
      `${CONTENTS}: antd roots without display: contents`
    ).toBeGreaterThanOrEqual(1)
  if (c.id.startsWith('du-11-'))
    expect(n, `${CONTENTS}: antd roots without display: contents`).toBe(3)
  if (c.id.startsWith('du-06-'))
    expect(n, `${CONTENTS}: antd roots without display: contents`).toBe(5)
  if (c.id === 'du-07-text-field-status')
    expect(n, `${CONTENTS}: antd roots without display: contents`).toBe(1)
}

async function captureState(page, p2Env, c, width) {
  if (process.env.RECORD === '1')
    throw new Error(
      'T-802: the package captures are frozen (7.F); nothing records them'
    )
  const root = await openState(page, p2Env, c, width)
  await act(page, c)
  await settleAnimations(page)
  await expectCascade(page)
  await dropContents(page, c)
  const target = targetOf(page, root, c)
  if (target !== page) await expect(target).toBeVisible()
  await expectPixelExact(target, `${c.name}-${width}.png`, { fullPage: false })
  await expectNoRuntimeSheets(page)
}

test.describe('T-802 @P0 component visuals', () => {
  test.use({ cookieState: 'essential' })

  test(`T-802 c1 @P0 the harness build serves every design-unit state with IMPL=${IMPL} through the allow-all proxy only`, async ({
    page,
    p2Env,
    request,
  }) => {
    // the harness variant of the build (the parity build has no harness page)
    expect(p2Env.build.variant).toBe('harness')
    expect((p2Env.appEnv && p2Env.appEnv.IMPL) || IMPL).toBe(IMPL)
    await routeAssets(page, p2Env)
    const res = await page.goto(harnessURL(p2Env, 'index'))
    expect(res.status()).toBe(200)
    const index = page.locator('[data-du-index]')
    await expect(index).toHaveAttribute('data-du-ready', 'true')
    await expect(index).toHaveAttribute('data-du-index', IMPL)
    expect(JSON.parse(await index.textContent())).toEqual(STATE_IDS)
    // an unknown state is a 404 of the page, the gateway never routes the harness path to the app
    const unknown = await request.get(harnessURL(p2Env, 'du-99-none'))
    expect(unknown.status()).toBe(404)
    const viaGateway = await request.get(
      new URL('/__du-harness/index/', p2Env.baseURL).href
    )
    expect(viaGateway.status()).toBe(404)
    expect(await viaGateway.text()).toBe('other service\n')
  })

  // the emulation's known answer: per source of CSS a layered, a :where() and a plain rule set margin-left
  // 11, 12 and 13 px; an old browser without layers keeps 12 and 13, one without :where() only 13. The
  // attached and the rewritten <style> are read in the same script that adds them, as a layout effect would.
  test(`T-802 c4 @P0 CASCADE=${
    CASCADE || 'unset'
  } emulation known answers: parser, linked, attached and rewritten <style>, read at once and after load`, async ({
    page,
    p2Env,
  }) => {
    const allow = new URL(p2Env.allowURL).origin
    const rules = (g) =>
      `@layer probe{#a${g}{margin-left:11px}}@supports (--antd-extract: 1){:where(#b${g}){margin-left:12px}}#c${g}{margin-left:13px}`
    const groups = [1, 2, 3, 4]
    await installCascade(page)
    await routeAssets(page, p2Env)
    await page.route(`${allow}/static/search/__t802-cascade.css`, (route) => {
      if (!CASCADE)
        return route.fulfill({ contentType: 'text/css', body: rules(2) })
      const { css, n } = stripCss(rules(2))
      cssDeleted.n += n
      return route.fulfill({ contentType: 'text/css', body: css })
    })
    await page.route(`${allow}/__t802-cascade/`, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><head><style>${rules(1)}</style>
<link rel="stylesheet" href="/static/search/__t802-cascade.css"></head><body>
${groups
  .map((g) => ['a', 'b', 'c'].map((x) => `<div id="${x}${g}"></div>`).join(''))
  .join('')}
<script>
const m = (g) => ['a', 'b', 'c'].map((x) => getComputedStyle(document.getElementById(x + g)).marginLeft)
const s = document.createElement('style'); s.textContent = ${JSON.stringify(
          rules(3)
        )}; document.head.appendChild(s)
const t = document.createElement('style'); document.head.insertBefore(t, document.head.firstChild)
t.innerHTML = ${JSON.stringify(rules(4))}
window.__t802Sync = [m(3), m(4)]
</script></body></html>`,
      })
    )
    await page.goto(`${allow}/__t802-cascade/`)
    await page.waitForLoadState('load')
    const want = {
      '': ['11px', '12px', '13px'],
      'nolayer': ['0px', '12px', '13px'],
      'nowhere': ['0px', '0px', '13px'],
    }[CASCADE]
    const got = await page.evaluate(() => ({
      sync: window.__t802Sync,
      loaded: [1, 2, 3, 4].map((g) =>
        ['a', 'b', 'c'].map(
          (x) => getComputedStyle(document.getElementById(x + g)).marginLeft
        )
      ),
    }))
    expect(got).toEqual({
      sync: [want, want],
      loaded: [want, want, want, want],
    })
    await expectCascade(page)
    // the rules each source lost: the linked file in the route, the three <style> in the page
    if (CASCADE) {
      const per = CASCADE === 'nowhere' ? 2 : 1
      expect({
        css: cssDeleted.n,
        style: await page.evaluate(() => window.__t802Cascade.n),
      }).toEqual({ css: per, style: 3 * per })
    }
  })

  for (const c of CAPTURES.filter((x) => x.cookie === 'essential' && !x.edge))
    for (const width of c.widths)
      test(`T-802 c2 @P0 ${c.name} at ${width} px equals the package capture (IMPL=${IMPL})`, async ({
        page,
        p2Env,
        guardLog,
      }) => {
        const declared = declaredOf(c.id)
        if (declared)
          for (const kind of Object.keys(declared))
            test
              .info()
              .annotations.push({ type: 'guard-expect', description: kind })
        await captureState(page, p2Env, c, width)
        if (declared) await expectDeclared(guardLog, declared)
      })

  for (const c of CAPTURES.filter((x) => x.edge))
    for (const width of c.widths)
      test(`T-802 c3 @P0 DU-08 edge state ${c.name} at ${width} px: ${c.edge.options} option(s), query "${c.edge.value}", 0 px against the package capture (IMPL=${IMPL})`, async ({
        page,
        p2Env,
      }) => {
        const root = await openState(page, p2Env, c, width)
        await act(page, c)
        await settleAnimations(page)
        await expectCascade(page)
        const box = root.getByRole('combobox')
        await expect(box).toHaveValue(c.edge.value)
        await expect(box).toHaveAttribute(
          'aria-expanded',
          String(c.edge.options > 0)
        )
        const options = root.getByRole('option')
        await expect(options).toHaveCount(c.edge.options)
        if (c.edge.text) await expect(options.first()).toHaveText(c.edge.text)
        await expectPixelExact(page, `${c.name}-${width}.png`, {
          fullPage: false,
        })
        await expectNoRuntimeSheets(page)
      })
})

test.describe('T-802 @P0 component visuals, no consent cookie', () => {
  test.use({ cookieState: 'absent' })

  for (const c of CAPTURES.filter((x) => x.cookie === 'absent'))
    for (const width of c.widths)
      test(`T-802 c2 @P0 ${c.name} at ${width} px equals the package capture (IMPL=${IMPL})`, async ({
        page,
        p2Env,
      }) => {
        await captureState(page, p2Env, c, width)
      })
})

// T-805 (41 I; R-023, R-043, R-074, R-086, R-087): computed styles = B0, in five clauses.
//   c1  computed-style census (40 §1 property list: every property getComputedStyle enumerates per engine,
//       custom properties included, plus the `content` of ::before / ::after, minus
//       test/baseline/t805-exclusions.json) of every element under <body> (the #__next tree and the portals)
//       on the 41 §2.5 engine subset at 1440 and 375; tagged @engines, so the runner's WebKit and Firefox
//       projects run it with their own baselines. Replaced units (OD-28(c)(b), e2e/fixtures/replaced-units.mjs):
//       elements below a unit's root or portal are keyed by unit and ordinal and its wrappers are left out
//       (census.mjs head; known answers in the c1 normaliser test).
//   c2  Chromium CDP CSS.forcePseudoState: per interactive element of five page shells, the style changes in
//       its subtree under a forced :hover, :focus, :focus-visible and :active (one at a time) = B0.
//   c3  motion census with reducedMotion 'no-preference' and animations on: per state change (modal, select,
//       popover, toast, loaders, cookie popup) and phase, the transitionrun / animationstart events, the
//       animations still running and the computed transition-* / animation-* longhands = B0. State changes are
//       made without pointer movement where the state is not a pointer state (a dispatched click, a key), so
//       the census holds the motion of the state change and not hover or press transitions (those are c2).
//       Replaced units as in c1; a wrapper's motion is kept.
//   c4  media-rule census of the runtime document.styleSheets and adoptedStyleSheets (CSS-in-JS included,
//       antd's own <style> elements left out, OD-28(c)(a)) per page shell, with the match state of every
//       condition at the M widths = B0.
//   c5  phase 7 (antd) cascade probes and layer rules: outside antd's own <style> elements (OD-28(c)(a)) no
//       @layer rule, no CSS-in-JS sheet or style element, no ant- class or --ant custom property on any page
//       shell, and the design's global element
//       rules (R-087: button, label, input, select, textarea, ul) on bare probes = B0; the probes antd adds at
//       7.0 (80 §1 PR 1) compare against this record. The 7.0 layer probes: a rule in `@layer antd` loses to the
//       unlayered search and design CSS on bare probes and app elements, the same rule unlayered wins = B0
//       (census.mjs layerProbes). antd's hashed keyframes (`css-<hash>-<name>`) may stand outside @layer antd
//       when no other sheet uses the name; c1 and c3 name them by the keyframes they hold (known answers below).
//       Below a replaced unit's root or portal ant- class tokens are not counted (OD-28(c)(b)).
//       Once styles/global/antd/extract-paths.json lists any path (7.2.p2), no antd component <style> is left
//       at runtime on any shell (css-var sheets only) and no @layer antd block; before, only the icon reset's
//       two (its @layer antd block and @keyframes loadingCircle).
// Baselines: JSON next to this spec (expectJsonBaseline; host baseline macOS arm64, owner notes §1). Pages are
// settled first (fonts, images, quiet network; 40 §5); the fixed clock; cookie state `essential` unless the
// state is the cookie popup.
import fs from 'node:fs'

import { test, expect } from '../fixtures/guard.mjs'
import {
  TEST_TIMEOUT,
  NAV_TIMEOUT,
  slow,
  openAt,
  quiet,
  fontsAndImages,
  neutralPointer,
  stackOrigins,
  rel,
  appQuiet,
  sizeOf,
} from '../lib/P1-06/page.mjs'
import {
  installHelpers,
  installMotionRecorder,
  styleCensus,
  markInteractive,
  forcedSnapshot,
  motionPhase,
  finiteAnimationsDone,
  mediaCensus,
  mediaMatches,
  layerCensus,
  probeCensus,
  layerProbes,
  importantProbe,
} from '../lib/P1-06/census.mjs'
import {
  expectJsonBaseline,
  explainStyleCensus,
} from '../lib/P1-06/baseline.mjs'
import { exclusionsFor } from '../lib/P1-06/exclusions.mjs'
import { ANTD_STYLE_ATTRS } from '../lib/P0-10/normalise.mjs'
import { REPLACED_UNITS } from '../fixtures/replaced-units.mjs'
import {
  ENGINE_STATES,
  ENGINE_WIDTHS,
  headerSearch,
  providersSearch,
  downloadButton,
  copyButton,
  sortBox,
  sortMenu,
  cookieText,
} from '../lib/P1-06/states.mjs'

test.use({ cookieState: 'essential' })

const M = [1920, 1440, 768, 767, 375]
// the cache paths of the antd styles the app CSS carries (scripts/antd-extract.mjs, 7.2.p2)
const EXTRACTED = Object.keys(
  JSON.parse(
    fs.readFileSync(
      new URL('../../styles/global/antd/extract-paths.json', import.meta.url),
      'utf8'
    )
  )
).length
const PSEUDO = ['hover', 'focus', 'focus-visible', 'active']

// the five page shells of c2 and the six of c4 / c5
const SHELLS = [
  { id: 'search', path: '/search/?q=climate' },
  { id: 'works', path: '/works/1001/' },
  { id: 'outputs', path: '/outputs/2001/' },
  { id: 'update', path: '/outputs/update/' },
  { id: 'providers', path: '/data-providers/' },
]
const SHELLS_C4 = [...SHELLS, { id: 'provider', path: '/data-providers/86/' }]
// c5 layer probes: the first app element of each selector on /outputs/update/
const LAYER_TARGETS = [
  '#__next header button',
  '#__next button',
  '#__next a',
  '#__next input',
  '#__next label',
  '#__next form',
  '#__next h1',
]

// the exclusion list of this engine: absent (null) = not captured yet for the engine, which fails the census
function exclusions(browserName) {
  const list = exclusionsFor(browserName)
  expect(
    list,
    `test/baseline/t805-exclusions.json has no capture for ${browserName} (42 §6: 3 captures on the golden build)`
  ).not.toBeNull()
  return list
}

// a settled page with fonts and every image loaded, at the top, the pointer on a neutral point
async function settled(page, tracker) {
  await quiet(page, tracker)
  await fontsAndImages(page)
  await quiet(page, tracker)
}

async function afterAction(page, tracker) {
  await neutralPointer(page)
  await page.evaluate(() =>
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  )
  await page.waitForFunction(() => window.scrollY === 0, null, {
    timeout: NAV_TIMEOUT,
  })
  await settled(page, tracker)
  await slow.poll(() => page.evaluate(finiteAnimationsDone)).toBe(true)
}

// ---------- c1 ----------

test.describe('T-805 c1 computed-style census, engine subset', () => {
  test.describe.configure({ timeout: TEST_TIMEOUT })
  for (const st of ENGINE_STATES)
    test.describe(st.id, () => {
      test.use({ cookieState: st.cookieState || 'essential' })
      for (const w of ENGINE_WIDTHS)
        test(`T-805 c1 @P1 @engines ${st.id} ${w}: computed styles of every element (40 §1 list) = B0`, async ({
          page,
          p2Env,
          browserName,
        }) => {
          const exclude = exclusions(browserName)
          await page.addInitScript(installHelpers)
          const { tracker } = await openAt(page, st.path, w)
          await settled(page, tracker)
          if (st.act) {
            await st.act(page, w)
            await afterAction(page, tracker)
          }
          const census = await page.evaluate(styleCensus, {
            exclude,
            origins: stackOrigins(p2Env),
            units: REPLACED_UNITS,
            antdAttrs: ANTD_STYLE_ATTRS,
          })
          expect(census.elements.length).toBeGreaterThan(50)
          await expectJsonBaseline(
            `t805-c1-${st.id}-${w}`,
            {
              state: st.id,
              url: rel(p2Env, page.url()),
              viewport: page.viewportSize(),
              engine: browserName,
              excluded: exclude.length,
              ...census,
            },
            { explain: explainStyleCensus }
          )
        })
    })
})

// OD-28(c)(b) known answers on a settled page: a synthetic unit appended to <body> (the same place each time)
// in a design form and in an antd-like form (display: contents wrappers, deeper nesting, other class tokens and
// style, an --ant- custom property, a transform-origin no transform uses, with rcPortalDefault an empty
// <body> div), censused with the unit listed. Equal with the unit listed, different without it; a 1 px
// change, an inherited value set on a wrapper, a wrapper with its own text or ::before content, a
// transform-origin a transform uses, a second empty <body> div and an added box all still differ; keyOf keys
// as walk does. c3: wrappers keep a motion key; an animation below a unit records its transform-origin.
const KA_UNITS = [{ du: 'DU-KA', root: '[data-p106-ka]', portals: [] }]
const KA_DESIGN =
  '<div data-p106-ka><div class="ka-box"><h2>Title</h2><button type="button">Close</button></div></div>'
const kaAntd = ({ wrapper = '', box = '', h2 = '', inner = '' } = {}) =>
  `<div data-p106-ka class="p106-ka-root"><div class="p106-ka-a" style="display: contents; --ant-ka-token: 1px;${wrapper}"><div class="p106-ka-b" style="display: contents"><div class="ka-box p106-ka-c" style="transform-origin: 3px 4px;${box}"><h2 style="${h2}">Title</h2>${inner}<button type="button">Close</button></div></div></div></div>`

function kaCensus({ html, exclude, units, css = '', emptyBodyDivs = 0 }) {
  const t = document.createElement('template')
  t.innerHTML = html
  const el = t.content.firstElementChild
  const style = document.createElement('style')
  style.textContent = css
  document.head.appendChild(style)
  document.body.appendChild(el)
  const empty = []
  for (let i = 0; i < emptyBodyDivs; i += 1) {
    empty.push(document.createElement('div'))
    document.body.insertBefore(empty[i], el)
  }
  const h = window.__p106
  const ex = new Set(exclude)
  const all = h.walk(null, { units })
  const out = all
    .filter(([e]) => e === el || el.contains(e))
    .map(([e, path]) => [
      path,
      h.styleOf(e, ex, null, path.includes('/<')),
      h.pseudoContent(e),
    ])
  out.push(
    all.map(([, path]) => path).filter((p) => /^body\[1\]\/[^/]+$/.test(p))
  )
  // the keys the motion recorder and running animations use (keyOf) for the boundary and an element below it
  const keys = [el, el.querySelector('button')].map((e) => h.keyOf(e, units))
  for (const e of empty) e.remove()
  const motion = []
  for (const [e, path, wrapper] of h.walk(null, { units, wrappers: true }))
    if (wrapper && el.contains(e)) motion.push(path)
  el.remove()
  style.remove()
  return { census: JSON.stringify(out), wrappers: motion, keys }
}

test.describe('T-805 c1 replaced-unit normaliser', () => {
  test.describe.configure({ timeout: TEST_TIMEOUT })
  test('T-805 c1 @P1 OD-28(c)(b) normaliser known answers: wrappers, nesting, classes and style pass; a 1 px change, an inherited value on a wrapper, wrapper text or ::before and an added box fail', async ({
    page,
    browserName,
  }) => {
    const exclude = exclusions(browserName)
    await page.addInitScript(installHelpers)
    const { tracker } = await openAt(page, '/outputs/update/', 1440)
    await settled(page, tracker)
    const run = (
      html,
      {
        units = KA_UNITS,
        css = '',
        emptyBodyDiv = false,
        emptyBodyDivs = emptyBodyDiv ? 1 : 0,
      } = {}
    ) => page.evaluate(kaCensus, { html, exclude, units, css, emptyBodyDivs })
    const design = await run(KA_DESIGN)
    expect(design.census).toContain('/<DU-KA>/h2[1]')
    expect((await run(kaAntd())).census).toBe(design.census)
    // the normaliser is what makes them equal
    expect((await run(kaAntd(), { units: [] })).census).not.toBe(
      (await run(KA_DESIGN, { units: [] })).census
    )
    // still compared: a 1 px change of a visible element
    expect((await run(kaAntd({ h2: 'padding-top: 1px' }))).census).not.toBe(
      design.census
    )
    // an inherited value set on a wrapper reaches what it wraps
    expect(
      (await run(kaAntd({ wrapper: ' letter-spacing: 1px;' }))).census
    ).not.toBe(design.census)
    // a display: contents element with its own text, or with ::before content, is not a wrapper
    expect(
      (await run(kaAntd({ inner: '<div style="display: contents">x</div>' })))
        .census
    ).not.toBe(design.census)
    expect(
      (
        await run(
          kaAntd({
            inner: '<div data-p106-ka-b style="display: contents"></div>',
          }),
          { css: '[data-p106-ka-b]::before { content: "x"; }' }
        )
      ).census
    ).not.toBe(design.census)
    // a transform-origin that a pure translation does not use is not compared; one that a scale uses is
    expect(
      (
        await run(
          KA_DESIGN.replace(
            'class="ka-box"',
            'class="ka-box" style="transform: translate(-50%, -50%)"'
          )
        )
      ).census
    ).toBe(
      (await run(kaAntd({ box: ' transform: translate(-50%, -50%);' }))).census
    )
    expect(
      (
        await run(
          KA_DESIGN.replace(
            'class="ka-box"',
            'class="ka-box" style="transform: scale(1.5)"'
          )
        )
      ).census
    ).not.toBe((await run(kaAntd({ box: ' transform: scale(1.5);' }))).census)
    expect(
      (
        await run(
          KA_DESIGN.replace(
            'class="ka-box"',
            'class="ka-box" style="transform: scale(1.5); transform-origin: 3px 4px"'
          )
        )
      ).census
    ).toBe((await run(kaAntd({ box: ' transform: scale(1.5);' }))).census)
    // an empty attribute-less <body> child: left out only for a unit entry with rcPortalDefault
    const rc = [{ ...KA_UNITS[0], rcPortalDefault: true }]
    const rcDesign = await run(KA_DESIGN, { units: rc })
    const rcAntd = await run(kaAntd(), { units: rc, emptyBodyDiv: true })
    expect(rcAntd.census).toBe(rcDesign.census)
    // keyOf (motion events, running animations) keys the boundary and its elements as walk does
    expect(rcAntd.keys).toEqual(rcDesign.keys)
    expect(rcAntd.keys[0]).toBe(
      JSON.parse(rcDesign.census)
        .at(-1)
        .findLast((p) => p.startsWith('body[1]/div['))
    )
    expect(rcAntd.census).toContain(JSON.stringify(rcAntd.keys[1]))
    expect((await run(kaAntd(), { emptyBodyDiv: true })).census).not.toBe(
      design.census
    )
    // only as many as the entries allow: a second empty <body> div is kept and differs
    expect(
      (await run(kaAntd(), { units: rc, emptyBodyDivs: 2 })).census
    ).not.toBe(rcDesign.census)
    // an added element with a box
    expect((await run(kaAntd({ inner: '<div></div>' }))).census).not.toBe(
      design.census
    )
    // c3: wrappers are listed for the motion census, under the unit's wrapper key
    const { wrappers } = await run(kaAntd())
    expect(wrappers).toHaveLength(2)
    for (const k of wrappers)
      expect(k).toMatch(/^body\[1\]\/div\[\d+\]\/<DU-KA>\/~div$/)
    // a `self` entry (DU-21, e2e/fixtures/replaced-units.json): the spinner is keyed under the loading box
    // in both trees; the box and its 'Loading' span are compared as outside any unit; another parent of a
    // design spinner (the TextField progress addon) is no unit
    const svg =
      '<svg class="styles-spinner-3zm_K styles-indeterminate-24wOy" viewBox="0 0 24 24" width="24" height="24"><circle r="9"></circle></svg>'
    const spin = `<div class="ant-spin ant-spin-spinning" style="display: contents; color: inherit; line-height: inherit">${svg}</div>`
    const box = (unit, span = '') =>
      `<div class="styles_loading-box__BBBBB" style="display: flex; align-items: center">${unit}<span${span}>Loading</span></div>`
    const du21 = { units: REPLACED_UNITS }
    const spinDesign = await run(box(svg), du21)
    expect(spinDesign.census).toContain('/<DU-21>/svg[1]')
    expect(spinDesign.census).toMatch(/"body\[1\]\/div\[\d+\]\/span\[1\]"/)
    expect((await run(box(spin), du21)).census).toBe(spinDesign.census)
    expect((await run(box(spin), { units: [] })).census).not.toBe(
      (await run(box(svg), { units: [] })).census
    )
    expect(
      (await run(box(spin, ' style="margin-left: 1px"'), du21)).census
    ).not.toBe(spinDesign.census)
    expect(
      (await run(box(spin).replace('align-items: center', ''), du21)).census
    ).not.toBe(spinDesign.census)
    const other = (unit) => `<div class="styles_addon__CCCCC">${unit}</div>`
    const otherDesign = await run(other(svg), du21)
    expect(otherDesign.census).not.toContain('<DU-21>')
    expect((await run(other(spin), du21)).census).not.toBe(otherDesign.census)
  })

  test('T-805 c3 @P1 OD-28(c)(b) motion origin known answers: below a unit an animation records its transform-origin; the same keyframes from another origin differ', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.addInitScript(installHelpers)
    await page.addInitScript(installMotionRecorder, { units: KA_UNITS })
    const { tracker } = await openAt(page, '/outputs/update/', 1440)
    await settled(page, tracker)
    const css =
      '@keyframes p106-ka-zoom { from { transform: scale(0.5); } to { transform: none; } } .ka-box { animation: p106-ka-zoom 40ms linear; }'
    const run = async (html) => {
      await page.evaluate(motionPhase, { origins: [], units: KA_UNITS })
      await page.evaluate(
        async ({ html, css }) => {
          const style = document.createElement('style')
          style.textContent = css
          document.head.appendChild(style)
          const t = document.createElement('template')
          t.innerHTML = html
          const el = t.content.firstElementChild
          const done = new Promise((resolve) => {
            el.addEventListener('animationend', resolve, { once: true })
            setTimeout(resolve, 2000)
          })
          document.body.appendChild(el)
          await done
          el.remove()
          style.remove()
        },
        { html, css }
      )
      const { events } = await page.evaluate(motionPhase, {
        origins: [],
        units: KA_UNITS,
      })
      return events.filter((e) => e.includes('<DU-KA>'))
    }
    const design = await run(KA_DESIGN)
    expect(design).toHaveLength(1)
    expect(design[0]).toMatch(
      /^animationstart body\[1\]\/div\[\d+\]\/<DU-KA>\/div\[1\] p106-ka-zoom  origin=\S+px \S+px$/
    )
    // the antd-like form animates from the design's centre: equal
    expect(await run(kaAntd({ box: ' transform-origin: 50% 50%;' }))).toEqual(
      design
    )
    // the same keyframes from a 3px 4px origin (rc-dialog's mouse position): differ
    const moved = await run(kaAntd())
    expect(moved).toHaveLength(1)
    expect(moved[0]).toMatch(/ origin=3px 4px$/)
    expect(moved).not.toEqual(design)
  })

  test('T-805 c5 @P1 OD-28(c)(b) hashed antd keyframes known answers: named by the keyframes they hold, a different animation still differs', async ({
    page,
    browserName,
  }) => {
    const exclude = exclusions(browserName)
    await page.addInitScript(installHelpers)
    const { tracker } = await openAt(page, '/outputs/update/', 1440)
    await settled(page, tracker)
    const names = await page.evaluate(
      ({ antdAttrs, exclude }) => {
        const h = window.__p106
        const add = (attrs, css) => {
          const s = document.createElement('style')
          for (const a of attrs) s.setAttribute(a, 'p106-ka')
          s.textContent = css
          document.head.appendChild(s)
          return s
        }
        const own = add(
          [],
          '@keyframes p106-ka-fade { from { opacity: 0.13 } to { opacity: 0.37 } }'
        )
        const same = add(
          ['data-css-hash'],
          '@keyframes css-ka1b2c-kaFade { from { opacity: 0.13 } to { opacity: 0.37 } } @keyframes css-ka1b2c-kaHalf { from { opacity: 0.13 } to { opacity: 0.38 } }'
        )
        const plain = add(
          [],
          '@keyframes css-ka1b2c-kaPlain { from { opacity: 0 } to { opacity: 1 } }'
        )
        h.setAnimationNames(antdAttrs)
        const el = document.createElement('div')
        el.style.animation = 'css-ka1b2c-kaFade 1s paused'
        document.body.appendChild(el)
        const census = h.styleOf(el, new Set(exclude))['animation-name']
        const out = {
          same: h.animationName('css-ka1b2c-kaFade'),
          half: h.animationName('css-ka1b2c-kaHalf'),
          list: h.animationName('css-ka1b2c-kaFade, p106-ka-fade'),
          plain: h.animationName('css-ka1b2c-kaPlain'),
          own: h.animationName('p106-ka-fade'),
          census,
        }
        el.remove()
        for (const s of [own, same, plain]) s.remove()
        h.setAnimationNames(antdAttrs)
        out.after = h.animationName('css-ka1b2c-kaFade')
        return out
      },
      { antdAttrs: ANTD_STYLE_ATTRS, exclude }
    )
    expect(names).toMatchObject({
      same: 'p106-ka-fade',
      list: 'p106-ka-fade, p106-ka-fade',
      // not antd's (no antd attribute): left as it is
      plain: 'css-ka1b2c-kaPlain',
      own: 'p106-ka-fade',
      census: 'p106-ka-fade',
      after: 'css-ka1b2c-kaFade',
    })
    expect(names.half).toMatch(/^antd-keyframes\(kaHalf:[0-9a-f]{8}\)$/)
  })
})

// ---------- c2 ----------

test.describe('T-805 c2 forced pseudo-classes (Chromium CDP)', () => {
  test.describe.configure({ timeout: TEST_TIMEOUT })
  for (const shell of SHELLS)
    for (const w of ENGINE_WIDTHS)
      test(`T-805 c2 @P1 ${shell.id} ${w}: forced hover, focus, focus-visible, active per interactive element = B0`, async ({
        page,
        p2Env,
        browserName,
      }) => {
        expect(
          browserName,
          'CSS.forcePseudoState is a Chromium CDP method'
        ).toBe('chromium')
        const exclude = exclusions(browserName)
        const origins = stackOrigins(p2Env)
        await page.addInitScript(installHelpers)
        const { tracker } = await openAt(page, shell.path, w)
        await settled(page, tracker)
        const cdp = await page.context().newCDPSession(page)
        await cdp.send('DOM.enable')
        await cdp.send('CSS.enable')
        await cdp.send('DOM.getDocument', { depth: 0 })
        const paths = await page.evaluate(markInteractive)
        expect(paths.length).toBeGreaterThan(5)
        const forced = {}
        for (let i = 0; i < paths.length; i += 1) {
          const { result } = await cdp.send('Runtime.evaluate', {
            expression: `window.__p106.forced[${i}]`,
          })
          const { nodeId } = await cdp.send('DOM.requestNode', {
            objectId: result.objectId,
          })
          await page.evaluate(forcedSnapshot, {
            i,
            exclude,
            origins,
            store: true,
          })
          const states = {}
          for (const pc of PSEUDO) {
            await cdp.send('CSS.forcePseudoState', {
              nodeId,
              forcedPseudoClasses: [pc],
            })
            const delta = await page.evaluate(forcedSnapshot, {
              i,
              exclude,
              origins,
              store: false,
            })
            await cdp.send('CSS.forcePseudoState', {
              nodeId,
              forcedPseudoClasses: [],
            })
            if (Object.keys(delta).length) states[pc] = delta
          }
          if (Object.keys(states).length) forced[paths[i]] = states
        }
        await cdp.detach()
        await expectJsonBaseline(`t805-c2-${shell.id}-${w}`, {
          shell: shell.id,
          url: rel(p2Env, page.url()),
          viewport: page.viewportSize(),
          interactive: paths,
          forced,
        })
      })
})

// ---------- c3 ----------

// a phase of a state change: once the reached state is asserted by the caller, every finite animation has
// ended, two frames have passed (the animation events of the last frame are dispatched), then the census
// (the initial 'load' phase: events of elements still in the document only, see motionPhase)
async function phase(page, p2Env, name) {
  await slow
    .poll(() => page.evaluate(finiteAnimationsDone), {
      timeout: NAV_TIMEOUT,
    })
    .toBe(true)
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  )
  return {
    phase: name,
    ...(await page.evaluate(motionPhase, {
      origins: stackOrigins(p2Env),
      initial: name === 'load',
      units: REPLACED_UNITS,
      antdAttrs: ANTD_STYLE_ATTRS,
    })),
  }
}

// a request gate: requests matching `match` wait until release(); the request is then handed to the guard's
// routing (fallback), so it is answered from the fixtures as usual
async function gate(page, match) {
  let release
  const opened = new Promise((r) => {
    release = r
  })
  let held = 0
  await page.route(match, async (route) => {
    held += 1
    await opened
    await route.fallback()
  })
  return { release: () => release(), held: () => held }
}

const MOTION = [
  {
    id: 'modal-cite',
    title: 'modal: the Cite modal opens and closes (/works/1001/)',
    path: '/works/1001/',
    run: async (page, p2Env, tracker, phases) => {
      const cite = page.getByRole('button', { name: 'Cite' })
      await cite.dispatchEvent('click')
      await slow(page.getByRole('heading', { name: 'Citation' })).toBeVisible()
      phases.push(await phase(page, p2Env, 'open'))
      // Esc closes only with the focus inside the modal (findings/07 J7 correction): the modal focuses its
      // close button when it opens
      await page.keyboard.press('Escape')
      await slow(page.getByRole('heading', { name: 'Citation' })).toHaveCount(0)
      phases.push(await phase(page, p2Env, 'closed'))
    },
  },
  {
    id: 'select-sort',
    title: 'select: the sort select opens and closes (/search/?q=climate)',
    path: '/search/?q=climate',
    run: async (page, p2Env, tracker, phases) => {
      await sortBox(page).dispatchEvent('click')
      await slow(sortMenu(page)).toBeVisible()
      phases.push(await phase(page, p2Env, 'open'))
      await sortBox(page).dispatchEvent('click')
      await slow(sortMenu(page)).toHaveCount(0)
      phases.push(await phase(page, p2Env, 'closed'))
    },
  },
  {
    id: 'select-suggestions',
    title:
      'select: the design Select of the providers header search lists suggestions (/data-providers/)',
    path: '/data-providers/',
    run: async (page, p2Env, tracker, phases) => {
      await providersSearch(page).focus()
      phases.push(await phase(page, p2Env, 'focused'))
      await page.keyboard.type('birk')
      await slow(
        page.getByText('Birkbeck Institutional Research Online')
      ).toBeVisible()
      phases.push(await phase(page, p2Env, 'suggestions'))
    },
  },
  {
    id: 'popover-csv',
    title:
      'popover: the "Download results in CSV" popover on hover (/search/?q=climate)',
    path: '/search/?q=climate',
    run: async (page, p2Env, tracker, phases) => {
      await downloadButton(page).hover()
      await slow(page.getByText('Download results in CSV')).toBeVisible()
      phases.push(await phase(page, p2Env, 'shown'))
      await neutralPointer(page)
      await slow(page.getByText('Download results in CSV')).toHaveCount(0)
      phases.push(await phase(page, p2Env, 'hidden'))
    },
  },
  {
    id: 'toast-copy',
    title:
      'toast: "Link copied" after the copy button, gone after its timeout (/search/?q=climate)',
    path: '/search/?q=climate',
    permissions: ['clipboard-read', 'clipboard-write'],
    run: async (page, p2Env, tracker, phases) => {
      await copyButton(page).dispatchEvent('click')
      await slow(page.getByText('Link copied', { exact: true })).toBeVisible()
      phases.push(await phase(page, p2Env, 'shown'))
      await slow(page.getByText('Link copied', { exact: true })).toHaveCount(0)
      phases.push(await phase(page, p2Env, 'gone'))
    },
  },
  {
    id: 'loader-filters',
    title:
      'loaders: the filters loading block while the aggregation is held (/search/?q=climate)',
    path: '/search/?q=climate',
    before: (page) =>
      gate(page, 'https://api.core.ac.uk/v3/search/works/aggregate'),
    held: true,
    run: async (page, p2Env, tracker, phases, g) => {
      await slow(page.locator('[class*="loading-block"]').first()).toBeVisible()
      phases.push(await phase(page, p2Env, 'loading'))
      g.release()
      await slow(page.locator('[class*="loading-block"]')).toHaveCount(0)
      await quiet(page, tracker)
      phases.push(await phase(page, p2Env, 'loaded'))
    },
  },
  {
    id: 'loader-bar',
    title:
      'loaders: the loading bar of a client navigation while its data request is held (/search/?q=climate)',
    path: '/search/?q=climate',
    run: async (page, p2Env, tracker, phases) => {
      await appQuiet(p2Env)
      const g = await gate(page, (u) => u.pathname.includes('/_next/data/'))
      const input = headerSearch(page)
      await input.focus()
      await input.fill('machine learning')
      phases.push(await phase(page, p2Env, 'typed'))
      await input.press('Enter')
      // the bar is a 0 px high box whose ::before draws the line (design LoadingBar): attached, not visible
      await slow(page.locator('[class*="loading-bar-"]').first()).toBeAttached()
      phases.push(await phase(page, p2Env, 'loading'))
      g.release()
      await slow(page).toHaveURL(
        `${p2Env.baseURL}/search/?q=machine+learning&page=1`,
        { timeout: NAV_TIMEOUT }
      )
      await slow(page.locator('[class*="loading-bar-"]')).toHaveCount(0)
      await quiet(page, tracker)
      await fontsAndImages(page)
      phases.push(await phase(page, p2Env, 'loaded'))
    },
  },
  {
    id: 'loader-similar',
    title:
      'loaders: "Loading suggested articles..." while the similar-works request is held (/works/1001/)',
    path: '/works/1001/',
    before: (page) => gate(page, 'https://api.core.ac.uk/v3/recommend'),
    held: true,
    run: async (page, p2Env, tracker, phases, g) => {
      await slow(page.getByText('Loading suggested articles...')).toBeVisible()
      phases.push(await phase(page, p2Env, 'loading'))
      g.release()
      await slow(page.getByText('Loading suggested articles...')).toHaveCount(0)
      await quiet(page, tracker)
      await fontsAndImages(page)
      phases.push(await phase(page, p2Env, 'loaded'))
    },
  },
  {
    id: 'cookie-popup',
    title:
      'cookie popup: shown on a first visit, gone after "Essential cookies only" (/outputs/update/)',
    path: '/outputs/update/',
    cookieState: 'absent',
    run: async (page, p2Env, tracker, phases) => {
      await slow(cookieText(page)).toBeVisible()
      phases.push(await phase(page, p2Env, 'shown'))
      await page
        .getByRole('button', { name: 'Essential cookies only' })
        .dispatchEvent('click')
      await slow(cookieText(page)).toHaveCount(0)
      phases.push(await phase(page, p2Env, 'accepted'))
    },
  },
]

test.describe('T-805 c3 motion census', () => {
  test.describe.configure({ timeout: TEST_TIMEOUT })
  for (const sc of MOTION)
    test.describe(sc.id, () => {
      test.use({ cookieState: sc.cookieState || 'essential' })
      test(`T-805 c3 @P1 ${sc.title} = B0`, async ({
        page,
        context,
        p2Env,
      }) => {
        if (sc.permissions)
          await context.grantPermissions(sc.permissions, {
            origin: new URL(p2Env.baseURL).origin,
          })
        const g = sc.before ? await sc.before(page) : null
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await page.addInitScript(installHelpers)
        await page.addInitScript(installMotionRecorder, {
          units: REPLACED_UNITS,
        })
        // a held request keeps the page from being quiet: the load phase is taken once hydrated
        const { tracker } = await openAt(page, sc.path, 1440, {
          settled: !sc.held,
        })
        const phases = []
        if (!sc.held) {
          await settled(page, tracker)
          phases.push(await phase(page, p2Env, 'load'))
        }
        await sc.run(page, p2Env, tracker, phases, g)
        expect(
          await page.evaluate(
            () => matchMedia('(prefers-reduced-motion: no-preference)').matches
          )
        ).toBe(true)
        await expectJsonBaseline(`t805-c3-${sc.id}`, {
          scenario: sc.id,
          url: rel(p2Env, page.url()),
          viewport: page.viewportSize(),
          reducedMotion: 'no-preference',
          phases,
        })
      })
    })
})

// ---------- c4 ----------

test.describe('T-805 c4 media-rule census', () => {
  test.describe.configure({ timeout: TEST_TIMEOUT })
  for (const shell of SHELLS_C4)
    test(`T-805 c4 @P1 ${shell.id}: @media rules of the runtime style sheets and their matches at the M widths = B0`, async ({
      page,
      p2Env,
    }) => {
      await page.addInitScript(installHelpers)
      const { tracker } = await openAt(page, shell.path, 1440)
      await settled(page, tracker)
      const census = await page.evaluate(mediaCensus, {
        origins: stackOrigins(p2Env),
        antdAttrs: ANTD_STYLE_ATTRS,
      })
      expect(census.sheets.length).toBeGreaterThan(0)
      const matches = {}
      for (const c of census.conditions) matches[c] = {}
      for (const w of M) {
        await page.setViewportSize(sizeOf(w))
        await page.waitForFunction((width) => window.innerWidth === width, w)
        for (const [c, m] of await page.evaluate(
          mediaMatches,
          census.conditions
        ))
          matches[c][w] = m
      }
      await expectJsonBaseline(`t805-c4-${shell.id}`, {
        shell: shell.id,
        url: rel(p2Env, page.url()),
        ...census,
        matches,
      })
    })
})

// ---------- c5 ----------

test.describe('T-805 c5 phase 7 cascade probes and layer rules', () => {
  test.describe.configure({ timeout: TEST_TIMEOUT })
  test('T-805 c5 @P1 layer rules: no @layer rule, CSS-in-JS sheet, ant- class or --ant property on any page shell', async ({
    page,
    p2Env,
  }) => {
    await page.addInitScript(installHelpers)
    const pages = {}
    const antdSheets = {}
    const runtimeSheets = {}
    for (const shell of SHELLS_C4) {
      const { tracker } = await openAt(page, shell.path, 1440)
      await settled(page, tracker)
      // antd's component <style> elements the runtime injected (not the css-var sheets, data-token-hash)
      runtimeSheets[shell.id] = await page.evaluate(() =>
        [...document.querySelectorAll('style[data-css-hash]')]
          .filter((st) => !st.hasAttribute('data-token-hash'))
          .map((st) => st.textContent.trim().slice(0, 80))
      )
      const { antd, ...census } = await page.evaluate(layerCensus, {
        antdAttrs: ANTD_STYLE_ATTRS,
        units: REPLACED_UNITS,
      })
      pages[shell.id] = census
      antdSheets[shell.id] = antd
    }
    for (const [id, c] of Object.entries(pages))
      expect(c, id).toMatchObject({
        rules: { CSSLayerBlockRule: 0, CSSLayerStatementRule: 0 },
        layerNames: [],
        adoptedStyleSheets: 0,
        cssinjsStyleElements: 0,
        antClassElements: 0,
        antCustomProperties: 0,
      })
    // antd's own sheets (OD-28(c)(a)): every top-level rule is in @layer antd, except what cssinjs never
    // layers: the cache-path rule, the CSS-variable sheets (only --ant- custom properties), the icon reset's
    // @keyframes loadingCircle and the hashed keyframes of the components (`css-<hash>-<name>`, OD-28(c)(b)),
    // names no other sheet uses. The SSR block is there on every shell.
    for (const [id, a] of Object.entries(antdSheets)) {
      expect(
        a.sheets.filter((s) => s.attr === 'data-antd-ssr'),
        `${id} SSR block`
      ).toHaveLength(1)
      const outside = a.sheets.flatMap((s) =>
        s.rules
          .filter(
            (r) =>
              !(
                (['CSSLayerBlockRule', 'CSSLayerStatementRule'].includes(
                  r.type
                ) &&
                  r.names.every((n) => n === 'antd')) ||
                (r.type === 'CSSStyleRule' &&
                  r.selector === '.data-ant-cssinjs-cache-path' &&
                  r.props.join() === 'content' &&
                  r.customProps === 0) ||
                (r.type === 'CSSStyleRule' &&
                  r.props.length === 0 &&
                  r.antCustomOnly) ||
                (r.type === 'CSSKeyframesRule' &&
                  (r.name === 'loadingCircle' ||
                    /^css-[0-9a-z]+-[A-Za-z_][\w-]*$/.test(r.name)) &&
                  !a.otherKeyframes.includes(r.name))
              )
          )
          .map((r) => ({ attr: s.attr, ...r }))
      )
      expect(outside, `${id} antd rules outside @layer antd`).toEqual([])
      // with no extracted path the icon reset is the runtime's @layer antd block; once the app CSS carries
      // antd styles (7.2.p2), the runtime injects no component <style> at all (80 per-PR item 1): an
      // extracted, unlayered rule would beat a runtime rule in @layer antd whatever the specificity
      expect(
        a.sheets.some((s) =>
          s.rules.some((r) => r.type === 'CSSLayerBlockRule')
        ),
        `${id} antd's @layer antd block`
      ).toBe(!EXTRACTED)
      if (EXTRACTED)
        expect(
          runtimeSheets[id],
          `${id} antd component <style> at runtime`
        ).toEqual([])
      else
        expect(
          runtimeSheets[id].map((text) => text.split('{')[0]),
          `${id} the icon reset and its keyframes only`
        ).toEqual(['@layer antd', '@keyframes loadingCircle'])
    }
    await expectJsonBaseline('t805-c5-layers', { pages })
  })

  for (const w of ENGINE_WIDTHS)
    test(`T-805 c5 @P1 cascade probes ${w}: the design's global element rules on bare button, label, input, select, textarea, ul probes = B0`, async ({
      page,
      p2Env,
      browserName,
    }) => {
      const exclude = exclusions(browserName)
      await page.addInitScript(installHelpers)
      const { tracker } = await openAt(page, '/outputs/update/', w)
      await settled(page, tracker)
      const probes = await page.evaluate(probeCensus, {
        exclude,
        origins: stackOrigins(p2Env),
      })
      // the design styles a bare button (lib/elements/button/button.css): the probe differs from a <div>
      expect(Object.keys(probes.probes.button).length).toBeGreaterThan(0)
      await expectJsonBaseline(`t805-c5-probes-${w}`, {
        url: rel(p2Env, page.url()),
        viewport: page.viewportSize(),
        ...probes,
      })
    })

  for (const w of ENGINE_WIDTHS)
    test(`T-805 c5 @P1 layer probes ${w}: a rule in @layer antd loses to the unlayered search and design CSS, the same rule unlayered wins = B0`, async ({
      page,
      p2Env,
      browserName,
    }) => {
      const exclude = exclusions(browserName)
      await page.addInitScript(installHelpers)
      const { tracker } = await openAt(page, '/outputs/update/', w)
      await settled(page, tracker)
      const probes = await page.evaluate(layerProbes, {
        exclude,
        targets: LAYER_TARGETS,
      })
      // the design styles a bare button and the app's own CSS its button: both beat the layered rule
      expect(probes.targets['probe button'].author.length).toBeGreaterThan(0)
      expect(probes.targets['#__next button'].author.length).toBeGreaterThan(0)
      // the layer is live: a UA or inherited value gives way to it
      expect(probes.targets['probe button'].layer.length).toBeGreaterThan(0)
      await expectJsonBaseline(`t805-c5-layer-probes-${w}`, {
        url: rel(p2Env, page.url()),
        viewport: page.viewportSize(),
        ...probes,
      })
    })

  for (const w of ENGINE_WIDTHS)
    test(`T-805 c5 @P1 !important under layers ${w}: a layered !important rule beats the design's unlayered !important helper (.sr-only), a layered normal rule does not`, async ({
      page,
    }) => {
      await page.addInitScript(installHelpers)
      const { tracker } = await openAt(page, '/outputs/update/', w)
      await settled(page, tracker)
      const probe = await page.evaluate(importantProbe)
      expect(probe).toEqual({
        design: {
          'position': 'absolute',
          'width': '1px',
          'margin-top': '-1px',
        },
        layeredNormal: {
          'position': 'absolute',
          'width': '1px',
          'margin-top': '-1px',
        },
        layeredImportant: {
          'position': 'static',
          'width': '37px',
          'margin-top': '0px',
        },
      })
    })
})

// T-007 (41 A; R-048, R-064; OD-49): per-route first-load JavaScript, gzip,
// from the build manifests of the build's .next (read through the Next 10
// adapter of test/static/adapters, read-only). A route's first load = the
// unique .js files of `/_app` plus the route in build-manifest.json (the
// definition behind Next 10's "First Load JS" column), each gzipped at level 9
// and summed. Never one number per chunk: the chunk graph changes between
// Next versions, the per-route sum is what a visitor downloads.
//
// Budget (OD-49): until 7.2 every route stayed within B0 + 10 %, cumulative,
// measured from B0. B0 below = the golden build of the local B0 link (42 §6
// item 2, G25-2: the raw build is not committed, its values are recorded here);
// the reader must still reproduce it. From 7.2 OD-49 is re-baselined per antd
// unit (owner decision 2026-11-19, "yes i need u to use antd components, but
// restyle them so that it will still look like as it did before"; applied by
// the work session under the owner's lean direction): after each unit the cap
// of a route is that unit's measured first-load JS gzip + 2 % (UNIT below),
// recorded in the unit's commit and docs/upgrade/records/7.2.md, with `was:`
// the previous unit's table.
//
// When test/baseline/build/ exists (the golden `.next` as `next/`, 42 §7) the
// reader must reproduce the B0 table on it before it reads a candidate (40 §8
// rule 7). T007_PRINT=1 prints the measured table (to record a new chain link).
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const {
  buildDirs,
  openBuild,
  byCodePoint,
  bundledSources,
} = require('./adapters')
const { baselineBuild } = require('./adapters/reference')

const BUDGET_PERCENT = 10
const UNIT_PERCENT = 2

const B0 = {
  link: 'B0-local',
  from: {
    commit: '689fec94a2a194dcf90b40d3a02dd81cac112e75',
    key: '1fb7e5b548c5ae8c',
    variant: 'default',
    mode: 'host',
    node: 'v18.20.8',
    buildId: 'fSewvhR0z-w12QYCnFd3s',
  },
  // route -> {files: unique .js files of /_app + the route, gzip: bytes}
  routes: {
    '/': { files: 12, gzip: 1256819 },
    '/404': { files: 12, gzip: 1257568 },
    '/_app': { files: 11, gzip: 1256585 },
    '/_error': { files: 12, gzip: 1260103 },
    '/data-providers': { files: 13, gzip: 1271154 },
    '/data-providers/[id]': { files: 13, gzip: 1273039 },
    '/error-card': { files: 12, gzip: 1257469 },
    '/outputs/[id]': { files: 15, gzip: 1278418 },
    '/outputs/update': { files: 12, gzip: 1261408 },
    '/search': { files: 12, gzip: 1269483 },
    '/works/[id]': { files: 15, gzip: 1278434 },
  },
}

// the cap table of the last antd unit (OD-49 per unit): its build's measure
// was: 7.2.DU-13 (build 1b36edc631276ecb, / 1376138, /search 1406443).
// 7.2.DU-03 (Button on antd Button, in _app through the Header): the other
// routes +22866 to +22894 (Button, its style hooks, Wave, the loading icon's
// CSSMotion and LoadingOutlined, Space.Compact, ButtonGroup: antd code that
// Button.js imports statically), /search +17048, /data-providers/[id] +17667,
// /outputs/[id] +17671, /works/[id] +17670 (part of it was already in the
// antd chunk those routes load)
// was: 7.2.DU-03 (build 47e8b04d24a3421b, / 1399016, /search 1423491).
// 7.2.DU-05 (Link and BaseLink on antd Typography, in _app through the
// Footer): every route +3570 to +3589 over the DU03f build a079551671828cf2
// (antd's Typography root, its style hook and useTypographySemantic; not
// Typography.Link's Base)
// was: 7.2.DU-05 (build bc6c9338791eedc4, / 1402600, /search 1427079).
// 7.2.DU-04 (Card on antd Card.Grid): over the DU05f build cd4a67ea05d01982,
// /, /404, /_app, /_error and /error-card unchanged, /data-providers +789,
// /data-providers/[id] +509, /outputs/[id] +535, /outputs/update +935,
// /search +516, /works/[id] +534 (Card.Grid and the unit in the route
// chunks of the card consumers; Card.js, with Tabs and Skeleton, not used)
// was: 7.2.DU-04 (build 6d5e8de688763e28, / 1402851, /search 1427846).
// 7.2.DU-11 (Popover on antd Popover): over the DU-04 build, /search +23612,
// /outputs/[id] +23661, /works/[id] +23663 (antd's Popover and Tooltip,
// @rc-component/tooltip, trigger, motion and portal, and the unit, in two
// new chunks of the popover routes), /data-providers/[id] +70, the other
// routes -9 to -12 (the route manifests)
// was: 7.2.DU-11 (build 1c83c01960dd46a8, / 1402840, /search 1451458).
// 7.2.DU-06 (Modal on antd Modal): over the DU-11 build, /search +19125,
// /outputs/[id] +19133, /works/[id] +19132, /data-providers/[id] +21480,
// /outputs/update +21271 (antd's Modal component without its statics,
// @rc-component/dialog and the unit in two new chunks of the modal routes;
// Modal.js imports Skeleton, the close icon and the footer statically, which
// do not render; react-focus-lock stays the one copy in _app), every other
// route +3149 to +3150 (_app's antd modules keep more exports, with the same
// module list)
// was: 7.2.DU-06 (build 2522d15de3b5b93c, / 1405990, /search 1470583).
// 7.2.DU-07 (Form, TextField and statics on antd Form and Input): over the
// DU-06 build, /, /404, /_app, /_error, /error-card -90171, /data-providers
// -85086: the Select port (the header search, in _app) imported Form from
// the package barrel, which kept the whole vendored package (Tippy, Popper,
// the markdown and d3 modules, react-focus-lock) in _app; it now imports the
// DU-07 statics, so the barrel moves to a shared chunk of the routes that
// still import it (SearchResult, the report form's Fieldset), and antd's
// Input (@rc-component/input) joins _app. /search +9018,
// /data-providers/[id] +13144 (the barrel back in a route chunk, antd's
// Input), /outputs/[id] +33407, /works/[id] +33409, /outputs/update +33191
// (also antd's Form: @rc-component/form, which Form.js imports whole with
// its Field, List and the async validator, and scroll-into-view-if-needed)
// 7.2.DU07f (the control passes the caller's onChange the browser's event and
// drops antd's css-var classes): every route +42 over dd52ec3ee9418957.
// was: 7.2.DU07f (build c9701dede6216ba5, / 1315861, /search 1479643).
// 7.2.DU-15 (Fieldset on antd Radio.Group): over the DU07f build, /search
// +11941, /outputs/[id] +5599, /works/[id] +5600 (antd's Radio.Group, the
// Radio and Radio.Button modules group.js imports statically with
// @rc-component/checkbox, and the unit, in a new chunk of the routes with a
// Fieldset), /outputs/update -84675 (the report form no longer imports the
// package barrel, which leaves that route), /data-providers/[id] -850, every
// other route +104 (_app's antd modules keep more exports, with the same
// module list)
// was: 7.2.DU-15 (build 08a06a26723dee3c, / 1315965, /search 1491584).
// 7.2.r (end review fixes, the DU-15 link re-measured): over the DU-15
// build, /outputs/[id] -33855 and /works/[id] -33857 (the report form modal
// loads on demand, with antd's Form and the Fieldset), /outputs/update -1096
// (chunk graph), /search +254,
// /data-providers +376, /data-providers/[id] +154, every other route +117
// (Button and Link drop antd's css-var classes)
const UNIT = {
  link: '7.2.DU-15',
  build: 'f66392c15d31c198',
  routes: {
    '/': { files: 5, gzip: 1316082 },
    '/404': { files: 5, gzip: 1316666 },
    '/_app': { files: 4, gzip: 1315813 },
    '/_error': { files: 5, gzip: 1316967 },
    '/data-providers': { files: 7, gzip: 1335070 },
    '/data-providers/[id]': { files: 11, gzip: 1461391 },
    '/error-card': { files: 5, gzip: 1316475 },
    '/outputs/[id]': { files: 11, gzip: 1478445 },
    '/outputs/update': { files: 9, gzip: 1378130 },
    '/search': { files: 13, gzip: 1491838 },
    '/works/[id]': { files: 11, gzip: 1478460 },
  },
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0)

// integer arithmetic: actual <= b0 * 1.10
const withinBudget = (actual, b0, percent = BUDGET_PERCENT) =>
  actual * 100 <= b0 * (100 + percent)

function measure(build) {
  const sizes = new Map()
  const gzipOf = (rel) => {
    if (!sizes.has(rel)) {
      const buf = fs.readFileSync(path.join(build.dir, rel))
      sizes.set(rel, zlib.gzipSync(buf, { level: 9 }).length)
    }
    return sizes.get(rel)
  }
  const routes = {}
  for (const page of Object.keys(build.buildManifest().pages).sort(
    byCodePoint
  )) {
    const files = build.pageFiles(page).filter((f) => f.endsWith('.js'))
    routes[page] = { files: files.length, gzip: sum(files.map(gzipOf)) }
  }
  return { routes, filesOf: (page) => build.pageFiles(page), gzipOf }
}

describe('T-007 @P1 bundle budget (first-load JS gzip per route)', () => {
  let build
  let measured

  beforeAll(() => {
    build = openBuild(buildDirs('T-007'))
    measured = measure(build)
    if (process.env.T007_PRINT === '1') {
      // eslint-disable-next-line no-console
      console.log(JSON.stringify(measured.routes, null, 2))
    }
    const golden = baselineBuild()
    if (golden) {
      const reproduced = measure(openBuild(golden)).routes
      if (JSON.stringify(reproduced) !== JSON.stringify(B0.routes)) {
        throw new Error(
          'T-007: the reader does not reproduce the B0 table on test/baseline/build/ (40 §8 rule 7)'
        )
      }
    }
  })

  test('T-007 @P1 every route stays within the last antd unit +2 % first-load JS gzip (OD-49 re-baselined per unit)', () => {
    const violations = Object.keys(UNIT.routes)
      .filter((route) => measured.routes[route])
      .filter(
        (route) =>
          !withinBudget(
            measured.routes[route].gzip,
            UNIT.routes[route].gzip,
            UNIT_PERCENT
          )
      )
      .map((route) => ({
        route,
        unit: UNIT.routes[route].gzip,
        cap: Math.floor((UNIT.routes[route].gzip * (100 + UNIT_PERCENT)) / 100),
        actual: measured.routes[route].gzip,
      }))
    expect(violations).toEqual([])
  })

  test('T-007 @P1 the measured routes are the B0 routes (a new route has no budget: it needs an owner decision)', () => {
    expect(Object.keys(measured.routes).sort(byCodePoint)).toEqual(
      Object.keys(B0.routes).sort(byCodePoint)
    )
    expect(Object.keys(UNIT.routes).sort(byCodePoint)).toEqual(
      Object.keys(B0.routes).sort(byCodePoint)
    )
  })

  test('T-007 @P1 the measure is a per-route sum over the build-manifest files: /_app files are in every route, sizes are positive', () => {
    const appFiles = measured.filesOf('/_app').filter((f) => f.endsWith('.js'))
    expect(appFiles.length).toBeGreaterThan(0)
    Object.keys(measured.routes).forEach((route) => {
      const files = measured.filesOf(route).filter((f) => f.endsWith('.js'))
      // unique files, shared ones counted once
      expect(new Set(files).size).toBe(files.length)
      appFiles.forEach((f) => expect(files).toContain(f))
      expect(measured.routes[route].files).toBe(files.length)
      expect(measured.routes[route].gzip).toBe(sum(files.map(measured.gzipOf)))
      expect(measured.routes[route].gzip).toBeGreaterThanOrEqual(
        measured.routes['/_app'].gzip
      )
      files.forEach((f) => expect(measured.gzipOf(f)).toBeGreaterThan(0))
    })
  })

  test('T-007 @P1 the budget arithmetic: the cap is B0 +10 % (and a unit +2 %) exactly, one byte over fails', () => {
    expect(withinBudget(1100, 1000)).toBe(true)
    expect(withinBudget(1101, 1000)).toBe(false)
    expect(withinBudget(0, 1000)).toBe(true)
    // a real B0 value: 1,256,819 -> cap 1,382,500.9
    expect(withinBudget(1382500, 1256819)).toBe(true)
    expect(withinBudget(1382501, 1256819)).toBe(false)
    // the per-unit cap: +2 % of the unit's measure
    expect(withinBudget(1020, 1000, UNIT_PERCENT)).toBe(true)
    expect(withinBudget(1021, 1000, UNIT_PERCENT)).toBe(false)
  })

  test('T-007 @P1 the B0 table carries its provenance (golden build of the B0-local link)', () => {
    expect(B0.link).toBe('B0-local')
    expect(B0.from.commit).toMatch(/^[0-9a-f]{40}$/)
    expect(B0.from.key).toMatch(/^[0-9a-f]{16}$/)
    Object.values(B0.routes).forEach((entry) => {
      expect(entry.gzip).toBeGreaterThan(0)
      expect(entry.files).toBeGreaterThan(0)
    })
    expect(UNIT.link).toMatch(/^7\.2\.DU-\d\d$/)
    expect(UNIT.build).toMatch(/^[0-9a-f]{16}$/)
  })
})

// antd's ConfigProvider imports its tooltip UniqueProvider unconditionally and
// renders it only with `tooltip.unique`, which search never sets; both builds
// alias it to an empty module (next.config.js), so no client chunk carries
// its unique popup stack (7.0 review, OD-49). From 7.2.DU-11 the Popover unit
// (antd's Popover, on antd's Tooltip and @rc-component/trigger) brings the
// tooltip and trigger modules it imports into the client chunks of the
// popover routes; the list is pinned, and the UniqueProviders stay out
const POPOVER_STACK = [
  'node_modules/@rc-component/trigger/es/Popup/Arrow.js',
  'node_modules/@rc-component/trigger/es/Popup/Mask.js',
  'node_modules/@rc-component/trigger/es/Popup/PopupContent.js',
  'node_modules/@rc-component/trigger/es/Popup/index.js',
  'node_modules/@rc-component/trigger/es/context.js',
  'node_modules/@rc-component/trigger/es/hooks/useAction.js',
  'node_modules/@rc-component/trigger/es/hooks/useAlign.js',
  'node_modules/@rc-component/trigger/es/hooks/useDelay.js',
  'node_modules/@rc-component/trigger/es/hooks/useOffsetStyle.js',
  'node_modules/@rc-component/trigger/es/hooks/useWatch.js',
  'node_modules/@rc-component/trigger/es/hooks/useWinClick.js',
  'node_modules/@rc-component/trigger/es/index.js',
  'node_modules/@rc-component/trigger/es/util.js',
  'node_modules/antd/es/tooltip/PurePanel.js',
  'node_modules/antd/es/tooltip/hook/useMergedArrow.js',
  'node_modules/antd/es/tooltip/index.js',
  'node_modules/antd/es/tooltip/style/index.js',
  'node_modules/antd/es/tooltip/util.js',
]
describe('T-007 @P1 antd modules left out of the client chunks', () => {
  test("T-007 @P1 the client chunks list only the Popover unit's @rc-component/trigger and antd/es/tooltip modules, no UniqueProvider", () => {
    const build = openBuild(buildDirs('T-007'))
    const listed = [...bundledSources(build, build.clientScripts())]
      .filter((p) =>
        /node_modules\/(@rc-component\/trigger|antd\/es\/tooltip)\//.test(p)
      )
      .sort(byCodePoint)
    expect(listed).toEqual([...POPOVER_STACK].sort(byCodePoint))
    expect(listed.filter((p) => /UniqueProvider/.test(p))).toEqual([])
  })
})

// The server bundles antd's ES modules with the one @ant-design/cssinjs copy
// the providers and _document share (next.config.js ANTD_ES_PACKAGES,
// eslint.config.js search/antd-imports). A required CommonJS antd, cssinjs or
// icons build would bring its own cssinjs cache and contexts: styles missing
// from the SSR block, no theme, no layer (7.0 review).
describe('T-007 @P1 antd on the server: bundled, one cssinjs copy', () => {
  test('T-007 @P1 no server page or chunk requires antd, @ant-design/cssinjs or @ant-design/icons; the cssinjs StyleContext is in exactly one chunk', () => {
    const build = openBuild(buildDirs('T-007'))
    const server = build.serverScripts()
    const requires = server
      .filter((s) =>
        /require\(\s*["'](antd|@ant-design\/cssinjs|@ant-design\/icons)(["'/])/.test(
          s.code
        )
      )
      .map((s) => s.rel)
      .sort(byCodePoint)
    expect(requires).toEqual([])
    const styleContext = server
      .filter((s) => /["']data-css-hash["']/.test(s.code))
      .map((s) => s.rel)
    expect(styleContext).toHaveLength(1)
  })
})

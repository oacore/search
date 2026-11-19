// T-003 (41 A; R-008, R-009, R-023, R-024, R-043, R-086; Q-066): the built
// CSS of the parity build (NEXT_DIR/static/css and the emitted CSS maps), read
// by the Next 10 adapter. Every rule is keyed by (source file, normalised
// selector list, at-rule chain, ordinal) through the CSS maps, never by a
// hash-stripped selector alone (review:00 X40.11), and its declarations equal
// the reference; per page, the cascade order of the keys equals the reference
// (global CSS import order, R-023). Reference and diff rules:
// test/static/adapters/reference.js (B0 at 2.5, provisional before).
// c6 (7.0 record §10 item 7): antd's CSS reaches the browsers of
// .browserslistrc without @layer (scripts/antd-flatten.cjs, records/7.2.md).
const path = require('path')

const postcss = require('postcss')
const browserslist = require('browserslist')
const caniuse = require('caniuse-lite')

const { buildDirs, openBuild, sha256 } = require('./adapters')
const { keyCss } = require('./adapters/css')
const { reference, diffEntries, summary } = require('./adapters/reference')
const {
  specificity,
  splitList,
  MARKER,
} = require('../../scripts/antd-flatten.cjs')
const extractedPaths = require('../../styles/global/antd/extract-paths.json')

const ROOT = path.resolve(__dirname, '..', '..')

const FEATURE_FAMILIES = ['prefers-*', 'hover', 'pointer', 'forced-colors']

// The extracted antd rules (scripts/antd-extract.mjs, 7.2 units) are generated
// from styles/antd-extract/units.js: c3 keeps the committed file equal to a
// fresh extract and c6 checks their cascade (first, zero specificity, no
// @layer). c1 and c2 compare the search CSS with B0 without them: their
// rules, media rules and places in the per-page order are keyed apart
// (`antd-extract:`), and c1 checks only that they ship exactly when units.js
// lists elements (decided by the work session under the owner's lean
// direction, 2026-11-19).
const EXTRACT = 'styles/global/antd/extract.css'

function derive(build) {
  const files = build.cssFiles()
  const keyed = keyCss(files, build.normaliseSource)
  const entries = {}
  for (const e of keyed.entries) {
    const kind = e.source === EXTRACT ? 'antd-extract' : 'rule'
    entries[`${kind}:${e.key}`] = e.decls.join(';')
  }
  // counts over the emitted CSS text (Q-066 color-mod, unresolved custom
  // media and @extend: R-008, R-009)
  entries['count:@media (--'] = String(keyed.raw.customMedia)
  entries['count:@extend'] = String(keyed.raw.extend)
  entries['count:color-mod('] = String(keyed.raw.colorMod)
  entries['count:color-mod( in keyed declarations'] = String(
    keyed.entries.reduce(
      (n, e) =>
        n + e.decls.reduce((m, d) => m + d.split('color-mod(').length - 1, 0),
      0
    )
  )
  entries['count:unmapped rules'] = String(keyed.raw.unmapped)
  entries['count:@media blocks with a custom media feature'] = String(
    keyed.media.filter((m) => m.features.some((f) => f.startsWith('--'))).length
  )
  // media rules (CSSMediaRule blocks, one per source block) per feature
  const media = keyed.media.filter((m) => m.source !== EXTRACT)
  const perFeature = {}
  for (const m of media)
    for (const f of m.features) perFeature[f] = (perFeature[f] || 0) + 1
  const extractMedia = keyed.media.filter((m) => m.source === EXTRACT)
  entries['antd-extract:media-rules'] = String(extractMedia.length)
  const families = {
    'prefers-*': Object.keys(perFeature)
      .filter((f) => f.startsWith('prefers-'))
      .reduce((n, f) => n + perFeature[f], 0),
    'hover': perFeature.hover || 0,
    'pointer': perFeature.pointer || 0,
    'forced-colors': perFeature['forced-colors'] || 0,
  }
  for (const f of FEATURE_FAMILIES)
    entries[`media-family:${f}`] = String(families[f])
  for (const f of Object.keys(perFeature).sort())
    entries[`media-feature:${f}`] = String(perFeature[f])
  entries['media-rules'] = String(media.length)
  // cascade order per page: _app CSS then the page's own, as the document
  // links them; run-length sources for reading, sha256 of the key sequence
  const byRel = new Map(files.map((f) => [f.rel, f]))
  for (const page of build.pages().filter((p) => p !== '/_app')) {
    const ids = build
      .pageFiles(page)
      .filter((rel) => rel.endsWith('.css'))
      .flatMap((rel) => (byRel.has(rel) ? keyed.fileKeys.get(rel) : []))
    const keys = ids
      .map(keyed.keyOfId)
      .filter((k) => !k.startsWith(`${EXTRACT} | `))
    const runs = []
    keys.forEach((k) => {
      const src = k.split(' | ')[0]
      const last = runs[runs.length - 1]
      if (last && last[0] === src) last[1]++
      else runs.push([src, 1])
    })
    entries[`order:${page}`] = `${sha256(keys.join('\n'))} ${runs
      .map(([s, n]) => `${s}*${n}`)
      .join(',')}`
  }
  return { entries }
}

const pick = (entries, prefix) =>
  Object.fromEntries(
    Object.entries(entries).filter(([k]) => prefix.some((p) => k.startsWith(p)))
  )

describe('T-003 @P0 built CSS', () => {
  let build
  let actual
  let ref
  beforeAll(() => {
    build = openBuild(buildDirs('T-003'))
    actual = derive(build)
    ref = reference('T-003', 't003-built-css', derive, actual, build).value
  })

  test('T-003 c1 @P0 rules keyed by (source file, normalised selectors, at-rule chain, ordinal) via the CSS maps; 0 @media (--, 0 @extend, color-mod( count (Q-066); declarations per key and per-page order = reference', () => {
    const a = actual.entries
    // every rule reached its source through the emitted CSS maps
    expect(a['count:unmapped rules']).toBe('0')
    // custom media resolved (postcss-custom-media importFrom, R-008) and
    // @extend expanded (postcss-extend-rule, R-009)
    expect(a['count:@media (--']).toBe('0')
    expect(a['count:@media blocks with a custom media feature']).toBe('0')
    expect(a['count:@extend']).toBe('0')
    // Q-066: the design button focus ring keeps `color-mod(` unresolved (7
    // occurrences since W83, whose cssnano 9 drops two duplicate box-shadows:
    // the --button-focus-ring custom property and the contained/focus
    // box-shadows), so it never renders
    expect(a['count:color-mod(']).toBe('7')
    expect(a['count:color-mod( in keyed declarations']).toBe('7')
    const ringKey = Object.keys(a).find(
      (k) =>
        k.startsWith(
          'rule:node_modules/@oacore/design/src/elements/button/button.css | :root | -'
        ) && a[k].includes('--button-focus-ring:')
    )
    expect(ringKey).toBeDefined()
    expect(a[ringKey]).toMatch(
      /--button-focus-ring:0 0 0 3px color-mod\(var\(--primary\) alpha\(25%\)\)/
    )
    // the module hash is removed only with the source file in the key: the
    // same local class in two styles.module.css files stays two keys
    const containers = Object.keys(a).filter((k) =>
      / \| \.styles_container \| /.test(k)
    )
    expect(
      new Set(containers.map((k) => k.split(' | ')[0])).size
    ).toBeGreaterThan(1)
    const rules = Object.keys(a).filter((k) => k.startsWith('rule:'))
    expect(rules.length).toBeGreaterThan(1000)
    // no CSS-module hash suffix survives in a module file's key
    expect(
      rules.filter((k) => /\.module\.css \|/.test(k) && k.includes('__'))
    ).toEqual([])
    const { uncovered } = diffEntries(
      'T-003',
      pick(ref.entries, ['rule:', 'count:', 'order:']),
      pick(a, ['rule:', 'count:', 'order:'])
    )
    expect(summary(uncovered)).toEqual({ count: 0, first: [] })
    // the extracted antd rules ship exactly when units.js lists elements, each
    // with its declarations, and none is keyed as a search rule
    const extracted = Object.keys(a).filter(
      (k) => k.startsWith('antd-extract:') && k !== 'antd-extract:media-rules'
    )
    expect(extracted.length > 0).toBe(Object.keys(extractedPaths).length > 0)
    expect(extracted.filter((k) => !a[k])).toEqual([])
    expect(rules.filter((k) => k.startsWith(`rule:${EXTRACT} | `))).toEqual([])
  })

  test('T-003 c2 @P0 media-rule count per feature (prefers-*, hover, pointer, forced-colors) = reference; a diff passes only as an AD row', () => {
    const a = actual.entries
    // today: one prefers-reduced-motion block (sanitize.css reduce-motion),
    // no hover, pointer or forced-colors media rules
    expect(pick(a, ['media-family:'])).toEqual({
      'media-family:prefers-*': '1',
      'media-family:hover': '0',
      'media-family:pointer': '0',
      'media-family:forced-colors': '0',
    })
    expect(a['media-feature:prefers-reduced-motion']).toBe('1')
    // default deny (42 §8): a diff passes only with a ledger row matching
    // test, key, from and to exactly, not withdrawn
    const key = 'media-family:hover'
    const changed = { ...pick(ref.entries, ['media-']), [key]: '1' }
    const row = { id: 'AD-000', test: 'T-003', key, from: '0', to: '1' }
    const keysOf = (rows) =>
      diffEntries('T-003', pick(ref.entries, ['media-']), changed, {
        rows,
      }).uncovered.map((d) => d.key)
    expect(keysOf([])).toEqual([key])
    expect(keysOf([row])).toEqual([])
    expect(keysOf([{ ...row, to: '2' }])).toEqual([key])
    expect(keysOf([{ ...row, test: 'T-805' }])).toEqual([key])
    expect(keysOf([{ ...row, withdrawn: 'reason, 2026-10-20' }])).toEqual([key])
    const { uncovered } = diffEntries(
      'T-003',
      pick(ref.entries, ['media-']),
      pick(a, ['media-'])
    )
    expect(summary(uncovered)).toEqual({ count: 0, first: [] })
  })

  test('T-003 c6 @P0 antd CSS without @layer: no @layer in the shipped CSS; antd rules only in the @supports (--antd-extract: 1) block, every selector :where-wrapped; no zero-specificity rule before it on any page; the .browserslistrc versions without cascade layers and without :where() are the recorded ones', () => {
    const marker = MARKER.replace('@supports ', '').replace(/\s/g, '')
    const ANTD = /\.(ant-|anticon|css-var-)|:where\(\.css-/
    const inMarker = (node) => {
      for (let p = node.parent; p; p = p.parent) {
        if (
          p.type === 'atrule' &&
          p.name === 'supports' &&
          p.params.replace(/\s/g, '') === marker
        )
          return true
      }
      return false
    }
    const layers = []
    const misplaced = []
    const unzeroed = []
    const blocks = {}
    const rulesOf = {}
    for (const file of build.cssFiles()) {
      const root = postcss.parse(file.css)
      root.walkAtRules((at) => {
        if (/^layer$/i.test(at.name))
          layers.push(`${file.rel} @layer ${at.params}`)
        if (at.name === 'supports' && at.params.replace(/\s/g, '') === marker)
          blocks[file.rel] = (blocks[file.rel] || 0) + 1
      })
      rulesOf[file.rel] = []
      root.walkRules((rule) => {
        if (
          rule.parent.type === 'atrule' &&
          /keyframes$/i.test(rule.parent.name)
        )
          return
        const antd = inMarker(rule)
        rulesOf[file.rel].push({ antd, selectors: splitList(rule.selector) })
        if (antd) {
          splitList(rule.selector).forEach((sel) => {
            if (!sel.startsWith(':where(') || specificity(sel)[0] !== 0)
              unzeroed.push(`${file.rel} ${sel}`)
          })
        } else if (ANTD.test(rule.selector))
          misplaced.push(`${file.rel} ${rule.selector}`)
      })
    }
    expect(layers).toEqual([])
    expect(misplaced).toEqual([])
    expect(unzeroed).toEqual([])
    // the block is in the _app CSS exactly when the extract names a style
    const appCss = build
      .pageFiles('/_app')
      .filter((rel) => rel.endsWith('.css'))
    const withBlock = Object.keys(blocks)
    if (Object.keys(extractedPaths).length) {
      expect(withBlock.length).toBe(1)
      expect(appCss).toContain(withBlock[0])
      expect(blocks[withBlock[0]]).toBe(1)
    } else expect(withBlock).toEqual([])
    // every page: what comes before antd's rules has a non-zero specificity,
    // so it wins over them as it did over @layer antd
    const before = []
    if (withBlock.length) {
      for (const page of build.pages()) {
        const seq = build
          .pageFiles(page)
          .filter((rel) => rel.endsWith('.css'))
          .flatMap((rel) => rulesOf[rel] || [])
        const first = seq.findIndex((r) => r.antd)
        expect(first).toBeGreaterThanOrEqual(0)
        seq.slice(0, first).forEach((r) =>
          r.selectors.forEach((sel) => {
            const sp = specificity(sel)
            if (!sp[0] && !sp[1] && !sp[2]) before.push(`${page} ${sel}`)
          })
        )
      }
    }
    expect(before).toEqual([])
    // the browser floors (caniuse-lite of the lock): without cascade layers
    // the 9 of the 7.0 record (PR 5), now given antd's rules unlayered; without
    // :where() (not "y": and_qq and bb 10 have only :is() or a prefixed form)
    // the 7 that drop antd's rules, as they drop @layer today (records/7.2.md)
    const list = browserslist(undefined, { path: ROOT })
    const lacking = (id) => {
      const data = caniuse.feature(require(`caniuse-lite/data/features/${id}`))
      return list.filter((b) => {
        const [name, version] = b.split(' ')
        return !/^y/.test((data.stats[name] || {})[version] || '')
      })
    }
    expect(list.length).toBe(35)
    expect(lacking('css-cascade-layers')).toEqual([
      'and_qq 14.9',
      'baidu 13.52',
      'bb 10',
      'bb 7',
      'ie_mob 11',
      'ie_mob 10',
      'kaios 3.0-3.1',
      'kaios 2.5',
      'op_mini all',
    ])
    expect(lacking('css-matches-pseudo')).toEqual([
      'and_qq 14.9',
      'bb 10',
      'bb 7',
      'ie_mob 11',
      'ie_mob 10',
      'kaios 2.5',
      'op_mini all',
    ])
  })
})

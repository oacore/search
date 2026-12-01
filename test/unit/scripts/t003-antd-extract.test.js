// T-003 c3, c4 (41 A; 7.0 record §10 items 4 and 7): antd's CSS in the app CSS
// without @layer. c3: the committed extract (styles/global/antd/extract.css,
// extract-paths.json) equals a fresh run of scripts/antd-extract.mjs over
// styles/antd-extract/units.js, and an extract of real antd components comes
// out flattened. c4: scripts/antd-flatten.cjs known answers (specificity,
// :where wrapping, order, layers, the cache-path map). The shipped CSS is
// checked by T-003 c5 (test/static/t003-built-css.test.js).
// Oracle: the expected strings and orders are written out per case.
const path = require('path')
const { spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..', '..', '..')
const SCRIPT = path.join(ROOT, 'scripts', 'antd-extract.mjs')
const {
  flatten,
  specificity,
  zeroed,
  splitList,
  MARKER,
} = require('../../../scripts/antd-flatten.cjs')

jest.setTimeout(120000)

const node = (args, input) =>
  spawnSync(process.execPath, args, {
    cwd: ROOT,
    encoding: 'utf8',
    input,
    env: { ...process.env, NODE_ENV: 'production' },
  })

describe('T-003 @P0 antd extract', () => {
  test('T-003 c3 @P0 the committed antd extract equals a fresh extract of styles/antd-extract/units.js; an extract of Button and Modal has no @layer, every rule inside the marker and :where-wrapped, and the cache paths of what it holds', () => {
    const check = node([SCRIPT, '--check'])
    expect([check.status, check.stderr]).toEqual([0, ''])
    // a real extract (not written): what a unit's entry gives
    const probe = node(
      ['--input-type=module', '-'],
      `import { extract } from ${JSON.stringify(SCRIPT)}
const r = extract((h) => [h('button', { key: 1 }, 'x'), h('modal', { key: 2, open: true })])
process.stdout.write(JSON.stringify(r))`
    )
    expect(probe.stderr).toBe('')
    const { css, paths } = JSON.parse(probe.stdout)
    expect(css).not.toMatch(/@layer/)
    expect(css).not.toMatch(/data-ant-cssinjs-cache-path/)
    const body = css.slice(css.indexOf(MARKER))
    expect(body.startsWith(`${MARKER}{\n`)).toBe(true)
    expect(body.endsWith('\n}\n')).toBe(true)
    const lines = body.split('\n').slice(1, -2)
    const rules = lines.filter((l) => !l.startsWith('@'))
    expect(rules.length).toBeGreaterThan(100)
    // every selector is zeroed up to its pseudo-element
    rules.forEach((l) => {
      const selectors = splitList(l.slice(0, l.indexOf('{')))
      selectors.forEach((s) => {
        expect(s.startsWith(':where(')).toBe(true)
        const rest = specificity(s)
        expect(rest[0]).toBe(0)
      })
    })
    // the token sheet, a component, keyframes
    expect(css).toMatch(/:where\(\.css-var-search\)\{--ant-/)
    expect(css).toMatch(/:where\(:where\(\.css-[a-z0-9]+\)\.ant-btn\)\{/)
    expect(css).toMatch(/@keyframes css-[a-z0-9]+-antZoomIn\{/)
    const kinds = Object.keys(paths).map((p) =>
      p.replace(/^css-[a-z0-9]+\|/, '').replace(/\|[^|]*$/, '')
    )
    expect(kinds.sort()).toEqual(
      [
        '|layer|ant-design-icons',
        'layer|Button-Button|ant-btn',
        'layer|Modal-Modal|ant-modal',
        'layer|Shared',
        'layer|Wave-Wave|ant-wave',
      ].sort()
    )
    Object.values(paths).forEach((hash) => expect(hash).toMatch(/^[a-z0-9]+$/))
  })

  test('T-003 c4 @P0 antd-flatten known answers: specificity, :where up to the pseudo-element, layers unwrapped, rules sorted by specificity, at-rules first, the cache-path map', () => {
    expect(specificity('a')).toEqual([0, 0, 1])
    expect(specificity('.a .b')).toEqual([0, 2, 0])
    expect(specificity('#x.a[href]:hover::before')).toEqual([1, 3, 1])
    expect(specificity(':where(.css-1).ant-btn')).toEqual([0, 1, 0])
    expect(specificity('a:where(.css-1)')).toEqual([0, 0, 1])
    expect(specificity('.a:not(.b, #c)')).toEqual([1, 1, 0])
    expect(specificity('.a [class^="ant-btn, x"]')).toEqual([0, 2, 0])
    expect(specificity('.a:nth-child(2n of .b)')).toEqual([0, 3, 0])
    expect(specificity('.a .b:before')).toEqual([0, 2, 1])
    expect(specificity('* > *')).toEqual([0, 0, 0])
    expect(zeroed('.a .b')).toBe(':where(.a .b)')
    expect(zeroed('.a::before')).toBe(':where(.a)::before')
    expect(zeroed('.a .b:after')).toBe(':where(.a .b):after')
    expect(zeroed('::selection')).toBe(':where(*)::selection')
    expect(zeroed('.a::-webkit-scrollbar-thumb:hover')).toBe(
      ':where(.a)::-webkit-scrollbar-thumb:hover'
    )
    expect(specificity(zeroed('.x .y .z'))).toEqual([0, 0, 0])
    expect(splitList('.a, .b:is(.c, .d), [x=","]')).toEqual([
      '.a',
      '.b:is(.c, .d)',
      '[x=","]',
    ])

    const input = [
      '.css-var-search{--ant-a:1;}',
      '@layer antd{.a .b{color:red;}.a{color:blue;margin:0 !important;}',
      '@media (max-width: 767px){.a,.a .b .c{padding:1px;}}}',
      '@layer antd, x;',
      '@keyframes css-1-z{0%{opacity:0;}}',
      '.data-ant-cssinjs-cache-path{content:"p|layer|A|ant-a:h1;q|B:h2";}',
    ].join('')
    const { css, paths } = flatten(input)
    expect(paths).toEqual({ 'p|layer|A|ant-a': 'h1', 'q|B': 'h2' })
    expect(css).toBe(
      [
        `${MARKER}{`,
        '@keyframes css-1-z{0%{opacity:0;}}',
        // (0,1,0) in source order, then (0,2,0), then (0,3,0)
        ':where(.css-var-search){--ant-a:1}',
        ':where(.a){color:blue;margin:0 !important}',
        '@media (max-width: 767px){:where(.a){padding:1px}}',
        ':where(.a .b){color:red}',
        '@media (max-width: 767px){:where(.a .b .c){padding:1px}}',
        '}',
        '',
      ].join('\n')
    )
    // selectors of one rule that stay adjacent stay one rule; of two rules, two
    expect(flatten('.a,.b{x:1}').css).toBe(
      `${MARKER}{\n:where(.a),:where(.b){x:1}\n}\n`
    )
    expect(flatten('.a{x:1}.b{x:1}').css).toBe(
      `${MARKER}{\n:where(.a){x:1}\n:where(.b){x:1}\n}\n`
    )
    // nothing to ship: no CSS, the map only
    expect(flatten('.data-ant-cssinjs-cache-path{content:"";}')).toEqual({
      css: '',
      paths: {},
    })
    expect(() => flatten('.a{.b{x:1}}')).toThrow(/nested rule/)
  })
})

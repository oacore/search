// T-006 (41 A, R-022, R-091): the design runtime config of the built app
// points the icons at /static/search/icons.svg. Until 7.F it was lib/config.js
// of @oacore/design, written by its postinstall from design.config.js; since
// the package left (CS-DSN-7) the app's Icon holds the same values
// (components/common/icon/config.ts) and the build compiles them into the
// client and server code. APP_ROOT = the app directory of a local
// `--install ci` build (the layout of the image's /app); default: the
// directory that holds NEXT_DIR.
const fs = require('fs')
const path = require('path')

const appRoot = () => {
  if (process.env.APP_ROOT) return path.resolve(process.env.APP_ROOT)
  if (process.env.NEXT_DIR)
    return path.dirname(path.resolve(process.env.NEXT_DIR))
  throw new Error(
    'T-006 needs APP_ROOT (app directory of the image or local build) or NEXT_DIR'
  )
}

const jsFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return jsFiles(path.join(dir, e.name))
    return e.name.endsWith('.js') ? [path.join(dir, e.name)] : []
  })

describe('T-006 @P0 design runtime config', () => {
  test('T-006 @P0 iconsPublicPath is /static/search/icons.svg in the built app', () => {
    const root = appRoot()
    // the package is gone from the installed tree (core-ui's site chrome,
    // @oacore/core-ui, is the only package of the scope)
    expect(
      fs.existsSync(path.join(root, 'node_modules', '@oacore', 'design'))
    ).toBe(false)
    const src = fs.readFileSync(
      path.join(root, 'components', 'common', 'icon', 'config.ts'),
      'utf8'
    )
    expect(src).toMatch(
      /const config = \{\n {2}publicPath: '\/static\/search',\n {2}iconsPublicPath: '\/static\/search\/icons\.svg',\n\}/
    )
    // both compilations hold the value the Icon renders
    const holds = (dir) =>
      jsFiles(path.join(root, '.next', dir)).some((f) =>
        fs.readFileSync(f, 'utf8').includes('/static/search/icons.svg')
      )
    expect(holds('static')).toBe(true)
    expect(holds('server')).toBe(true)
    // the served sprite exists in the built app
    expect(fs.existsSync(path.join(root, 'public', 'icons.svg'))).toBe(true)
  })
})

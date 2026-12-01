const fs = require('fs')
const path = require('path')

// Server stubs for the client-only parts of the antd units (7.0 record §10
// item 5, T-611 heap): a module under `dir` beside which a
// `<name>.server.<ext>` file exists resolves to that file in the server build
// (webpack resolve.alias), so the server never loads antd code that renders
// only on the client. Both the extensionless request and the request with the
// module's own extension are aliased, and for an `index` module also its
// directory (the app imports `components/layout/header`, whose request names
// the directory, not `index`); the client build keeps the module.
const EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx']

const serverStubAliases = (dir) => {
  if (!fs.existsSync(dir)) return {}
  const aliases = {}
  fs.readdirSync(dir, { recursive: true })
    .map(String)
    .sort()
    .forEach((rel) => {
      const match = /^(.*)\.server(\.[jt]sx?)$/.exec(rel)
      if (!match) return
      const base = path.join(dir, match[1])
      const stub = path.join(dir, rel)
      const own = EXTENSIONS.filter((ext) => fs.existsSync(`${base}${ext}`))
      if (own.length !== 1) {
        throw new Error(
          `server stub ${rel}: expected one module ${match[1]}.{js,jsx,ts,tsx}, found ${own.length}`
        )
      }
      aliases[`${base}$`] = stub
      aliases[`${base}${own[0]}$`] = stub
      if (path.basename(base) === 'index') {
        aliases[`${path.dirname(base)}$`] = stub
        aliases[`${path.dirname(base)}/$`] = stub
      }
    })
  return aliases
}

module.exports = { serverStubAliases }

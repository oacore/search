// T-611 c3 (41 F; 7.0 record §10 item 5): the server stubs of the client-only
// antd parts. A `<name>.server.<ext>` beside a module under components/
// replaces it in the server build (utils/server-stubs.js, next.config.js);
// the extensionless request and the request with the module's extension are
// both aliased, and for an index module its directory (with and without the
// trailing slash); a stub without exactly one module beside it is an error.
// Oracle: the expected alias maps are written out per case.
const fs = require('fs')
const os = require('os')
const path = require('path')

const { serverStubAliases } = require('../../../utils/server-stubs')

const ROOT = path.resolve(__dirname, '..', '..', '..')

const tree = (files) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'server-stubs-'))
  files.forEach((f) => {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true })
    fs.writeFileSync(path.join(dir, f), '')
  })
  return dir
}

describe('T-611 @P1 server stubs', () => {
  test('T-611 c3 @P1 server stub aliases known answers; components/ has the DU-06 Modal stub only (7.2.DU-06)', () => {
    const dir = tree([
      'a/modal.jsx',
      'a/modal.server.jsx',
      'b/select.tsx',
      'b/select.server.js',
      'c/plain.jsx',
      'd/index.tsx',
      'd/index.server.tsx',
    ])
    expect(serverStubAliases(dir)).toEqual({
      [`${dir}/a/modal$`]: `${dir}/a/modal.server.jsx`,
      [`${dir}/a/modal.jsx$`]: `${dir}/a/modal.server.jsx`,
      [`${dir}/b/select$`]: `${dir}/b/select.server.js`,
      [`${dir}/b/select.tsx$`]: `${dir}/b/select.server.js`,
      [`${dir}/d/index$`]: `${dir}/d/index.server.tsx`,
      [`${dir}/d/index.tsx$`]: `${dir}/d/index.server.tsx`,
      [`${dir}/d$`]: `${dir}/d/index.server.tsx`,
      [`${dir}/d/$`]: `${dir}/d/index.server.tsx`,
    })
    expect(() => serverStubAliases(tree(['x.server.js']))).toThrow(
      /server stub x\.server\.js: expected one module x\.\{js,jsx,ts,tsx\}, found 0/
    )
    expect(() =>
      serverStubAliases(tree(['x.js', 'x.jsx', 'x.server.js']))
    ).toThrow(/found 2/)
    expect(serverStubAliases(path.join(dir, 'missing'))).toEqual({})
    const components = path.join(ROOT, 'components')
    expect(serverStubAliases(components)).toEqual({
      [`${components}/common/modal/antd-modal$`]: `${components}/common/modal/antd-modal.server.tsx`,
      [`${components}/common/modal/antd-modal.tsx$`]: `${components}/common/modal/antd-modal.server.tsx`,
    })
  })
})

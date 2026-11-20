// T-011 c4 (41 A, R-075; 80 §5 item 5, CS-AN-6): the CI-1 design-import guard,
// run locally (the CI step is DevOps and stays with the owner). The package
// left at 7.F.4 (CS-DSN-7); T-008 c4 checks the install side.
//
// 80 §5 item 5 gives
//   git grep -n -e '@oacore/design' -e "from ['\"]design" \
//     -- . ':!docs' ':!*.md'
// Its first pattern also matches prose that stays: the provenance comments
// of the ports, the eslint ban of the package, tooling and tests that name it,
// and the frozen records (the append-only ledger and baselines under
// test/baseline, the fault patches, the T-417 references). So the guard keeps
// the plan's second pattern and narrows the first to a module specifier: a
// quoted `@oacore/design` (or a subpath) right after from, import, import(,
// require(, require.resolve( or jest.mock/doMock/requireActual(. It skips the
// docs, Markdown, the fault records and this file.
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execFileSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..', '..')
const SELF = path.relative(ROOT, __filename)

const S = '[[:space:]]*'
const LOADER = [
  `from${S}`,
  `import${S}`,
  `import${S}\\(${S}`,
  `require${S}\\(${S}`,
  `require\\.resolve${S}\\(${S}`,
  `jest\\.(mock|doMock|requireActual)${S}\\(${S}`,
].join('|')
const PATTERNS = [`(${LOADER})['"\`]@oacore/design`, `from ['"]design`]
const PATHSPEC = ['.', ':!docs', ':!*.md', ':!test/faults', `:!${SELF}`]

const grep = (cwd, extra, spec) => {
  try {
    return execFileSync(
      'git',
      [
        'grep',
        '-n',
        '-E',
        ...extra,
        ...PATTERNS.flatMap((p) => ['-e', p]),
      ].concat(['--', ...spec]),
      { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }
    )
      .split('\n')
      .filter(Boolean)
  } catch (e) {
    if (e.status === 1) return [] // git grep: no match
    throw e
  }
}

describe('T-011 @P0 design-import guard', () => {
  test('T-011 c4 @P0 no tracked file outside the docs and records loads @oacore/design or design', () => {
    expect(grep(ROOT, [], PATHSPEC)).toEqual([])

    // the guard can fail: each loader form hits, prose does not
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 't011-c4-'))
    try {
      const hits = [
        "import { Header } from '@oacore/design'",
        "import '@oacore/design/lib/index.css'",
        'const d = require("@oacore/design")',
        "require.resolve('@oacore/design/package.json')",
        "await import('@oacore/design/lib/modules')",
        "jest.mock('@oacore/design', () => ({}))",
        'export { Button } from "design/elements"',
      ]
      const prose = [
        '// ported from @oacore/design src/elements/heading.jsx',
        "const message = '@oacore/design was removed (7.F)'",
        "{ name: '@oacore/design' }",
      ]
      hits.forEach((l, i) => fs.writeFileSync(path.join(dir, `h${i}.js`), l))
      prose.forEach((l, i) => fs.writeFileSync(path.join(dir, `p${i}.js`), l))
      const found = grep(dir, ['--no-index'], ['.'])
        .map((l) => l.split(':')[0])
        .sort()
      expect(found).toEqual(hits.map((_, i) => `h${i}.js`))
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

import EXTRACTED from '../global/antd/extract-paths.json'

// cssinjs learns which antd styles a page already has from the `content` of its
// cache-path rule (@ant-design/cssinjs util/cacheMapUtil): a path listed there
// with no `<style>` element of its own is taken as a style of the CSS file, and
// the runtime injects nothing for it. pages/_document adds the paths of the
// styles that the app CSS carries (styles/global/antd/extract.css, written by
// scripts/antd-extract.mjs) to the rule of its SSR block. With no extracted
// path the block is unchanged.
const RULE = /\.data-ant-cssinjs-cache-path\{content:"([^"]*)";\}/

const serialise = (map) =>
  `.data-ant-cssinjs-cache-path{content:"${Object.keys(map)
    .map((path) => `${path}:${map[path]}`)
    .join(';')}";}`

export default function withExtractedPaths(css, extracted = EXTRACTED) {
  if (!Object.keys(extracted).length) return css
  const match = RULE.exec(css)
  const map = {}
  if (match) {
    match[1]
      .split(';')
      .filter(Boolean)
      .forEach((item) => {
        const [path, hash] = item.split(':')
        map[path] = hash
      })
  }
  Object.keys(extracted).forEach((path) => {
    if (!(path in map)) map[path] = extracted[path]
  })
  return match
    ? css.replace(RULE, () => serialise(map))
    : `${css}${serialise(map)}`
}

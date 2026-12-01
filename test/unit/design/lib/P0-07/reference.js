// T-417 package reference (P0-07): one JSON file per design component under
// ./reference/, recorded from the installed @oacore/design 5.0.74 package
// (IMPL=design) and frozen since 7.F, when the package run and its recording
// were retired (80 §5 item 1). Files are never edited by hand: W0.5, W5, 7.1,
// 7.2 and the app's implementation since compare with them (T-417 c3).
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..')
const DIR = path.join(__dirname, 'reference')
const SCHEMA = 1

const fileOf = (name) => path.join(DIR, `${name}.json`)

const read = (name) => {
  const file = fileOf(name)
  if (!fs.existsSync(file)) {
    throw new Error(
      `T-417: no package reference ${path.relative(
        ROOT,
        file
      )} (the references are frozen since 7.F)`
    )
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (data.schema !== SCHEMA)
    throw new Error(`T-417: ${name}.json has schema ${data.schema}`)
  return data
}

const list = () =>
  fs.existsSync(DIR)
    ? fs
        .readdirSync(DIR)
        .filter((f) => f.endsWith('.json'))
        .map((f) => f.slice(0, -5))
        .sort()
    : []

module.exports = {
  SCHEMA,
  DIR,
  fileOf,
  read,
  list,
}

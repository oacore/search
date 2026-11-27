// The consent cookies as core-ui's cookie hooks (@oacore/core-ui/site, shared
// with the about site) see them. The hooks read document.cookie into one
// module-level snapshot, once per page load, and again only after their own
// consent handler writes. A test that changes the cookie jar between mounts
// emulates the next page load with reloadSiteCookies(): the consent cookies
// whose value is "true" go through the handler (it removes both and writes
// those back), which makes the hooks read the jar again, and the jar is then
// put back as it was (a "false" or other value reads as false either way).
const React = require('react')
const { act, render } = require('@testing-library/react')
const { useCookieHandler } = require('@oacore/core-ui/site')

const NAMES = ['essential_cookies_allowed', 'analytics_cookies_allowed']

const readJar = () =>
  Object.fromEntries(
    document.cookie
      .split('; ')
      .filter(Boolean)
      .map((pair) => {
        const i = pair.indexOf('=')
        return [pair.slice(0, i), pair.slice(i + 1)]
      })
      .filter(([name]) => NAMES.includes(name))
  )

const reloadSiteCookies = () => {
  const jar = readJar()
  let handler
  const Probe = () => {
    handler = useCookieHandler()
    return null
  }
  const view = render(React.createElement(Probe))
  const id = NAMES.filter((name) => jar[name] === 'true').join(',')
  act(() => {
    handler({ preventDefault() {}, currentTarget: { id } })
  })
  view.unmount()
  // the jar as the test left it
  for (const name of NAMES) {
    document.cookie = `${name}=; Max-Age=0; Path=/`
    if (jar[name] !== undefined)
      document.cookie = `${name}=${jar[name]}; Path=/`
  }
}

module.exports = { reloadSiteCookies }

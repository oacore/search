// P0-15 consent helpers (T-740, J28; Q-070): the cookie writes of the consent popup as the browser receives
// them, and the popup itself. Since the cookie bar comes from @oacore/core-ui/site (SiteCookiesPopup and its
// js-cookie hooks, shared with the about site), the popup removes both cookies with `path=/`, then writes the
// chosen ones:
//   "Essential cookies only"  button id `essential_cookies_allowed`
//   "I agree"                 button id `essential_cookies_allowed,analytics_cookies_allowed`
// every written cookie is `<name>=true; path=/; expires=<one year ahead>` (js-cookie formatting, no other
// attribute); a removal is `<name>=; path=/; expires=<yesterday>`. The dates are read relative to the write.
export const ESSENTIAL = 'essential_cookies_allowed'
export const ANALYTICS = 'analytics_cookies_allowed'
export const YEAR = 365 * 24 * 60 * 60

// the strings the popup assigns to document.cookie, with the expiry date replaced by what it means
// (cookieWrites normalises: <past> for a date before the write, <one year> for one about a year ahead)
export const REMOVE = (name) => `${name}=; path=/; expires=<past>`
export const SET = (name) => `${name}=true; path=/; expires=<one year>`

// init script (runs before any page script): every string assigned to document.cookie in this document
export const cookieLogInit = () => {
  const desc = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')
  window.__p15cookies = []
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get() {
      return desc.get.call(this)
    },
    set(v) {
      window.__p15cookies.push(String(v))
      desc.set.call(this, v)
    },
  })
}

// the writes of this document, each `expires=<date>` replaced by <past> or <one year> (within two minutes of a
// year from now); any other date is kept as written, so it shows in a failure
export const cookieWrites = async (page) => {
  const writes = await page.evaluate(() => window.__p15cookies || [])
  const now = Date.now()
  return writes.map((w) =>
    w.replace(/expires=([^;]+)/i, (all, date) => {
      const t = Date.parse(date)
      if (Number.isNaN(t)) return all
      if (t < now) return 'expires=<past>'
      if (Math.abs(t - (now + YEAR * 1000)) < 2 * 86400 * 1000)
        return 'expires=<one year>'
      return all
    })
  )
}

export const popupOf = (page) => page.locator('#cookies-popup')

// a cookie of the consent family as the guard sets it (path /, far expiry), with any value
export const consentCookie = (name, value, url) => ({
  name,
  value,
  url,
  expires: Math.floor(Date.now() / 1000) + YEAR,
})

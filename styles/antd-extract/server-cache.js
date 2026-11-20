import { createCache } from '@ant-design/cssinjs'

// The server renders every page into a cssinjs cache of its own (its SSR block
// is built from that request's css-var entries only). The component styles
// and the theme tokens that antd computes for a request do not depend on the
// request: they are kept here, in one cache for the server's life, and each
// request's cache starts with them, so antd computes a component's style
// string once per server, not once per request (useStyleRegister skips its
// style function for a path in the cache). The css-var entries stay per
// request, so the SSR block is the same. The entries are arrays that cssinjs
// replaces, never changes, so the two caches can share them.
const KEPT = /^(style|token)%/

const shared = createCache()

export function requestCache() {
  const cache = createCache()
  shared.cache.forEach((value, key) => {
    cache.cache.set(key, value)
    cache.updateTimes.set(key, shared.updateTimes.get(key))
  })
  return cache
}

// after a request's render: its new style and token entries join the kept ones
export function keepStyles(cache) {
  cache.cache.forEach((value, key) => {
    if (KEPT.test(key) && !shared.cache.has(key)) {
      shared.cache.set(key, value)
      shared.updateTimes.set(key, cache.updateTimes.get(key))
    }
  })
}

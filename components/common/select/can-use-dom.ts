// from @oacore/design src/utils/can-use-dom.js (bbc35a0), read once at load
const canUseDOM = !!(
  typeof window !== 'undefined' &&
  window.document &&
  window.document.createElement
)

export default canUseDOM

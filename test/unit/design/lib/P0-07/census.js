// T-417 census engine (P0-07). Renders one state of a design unit in jsdom and
// records, as canonical strings:
// - dom: the rendered DOM of the unit (container and its portals), tag,
//   attributes in DOM order (class tokens in order) and text;
// - interactions (c2): for every element of the unit and every interaction
//   (click, dblclick, hover, focus, Enter, Space, Esc, ArrowDown) on a fresh
//   render: the DOM mutations, the focused element, the URL and navigation
//   intents, the network requests, the checkValidity() changes, the cookie
//   writes, the callbacks called and the console output;
// - overlays (c4): with the overlay open, window blur, scroll by 100 px and
//   resize by +1 and -1 px: DOM mutations, focus, network.
// Timing is fake and fixed: every observation is taken 300 ms (fake time,
// timers in order with the microtasks between them) after the action, so
// "hover 300 ms" is the pointer held for 300 ms. Keyboard interactions focus
// the element first (a no-op when it is not focusable) and press the key on
// the active element, as a user does.
// Navigation is never performed by jsdom: an anchor activation or a form
// submission that nobody prevented is recorded as an intent and then
// prevented at the window (the last listener of the bubbling path).
// jsdom has no setImmediate: the core-js polyfill the Babel config injected
// into this file (useBuiltIns: 'usage') until CS-SWC-1, now imported by hand
require('core-js/modules/web.immediate')
const crypto = require('crypto')
const util = require('util')

const React = require('react')

const {
  render,
  act,
  cleanup,
  userEvent,
  screen,
} = require('../../../../utils/render')
const { FIXED_NOW } = require('../../../../utils/clock')
// OD-28(c)(b): the units replaced by antd (unitDom below)
const replacedUnits = require('../../../../../e2e/fixtures/replaced-units.json')

const INTERACTIONS = [
  'click',
  'dblclick',
  'hover',
  'focus',
  'Enter',
  'Space',
  'Esc',
  'ArrowDown',
]
const KEYS = {
  Enter: '{Enter}',
  Space: '[Space]',
  Esc: '{Escape}',
  ArrowDown: '{ArrowDown}',
}
const WINDOW_EVENTS = ['blur', 'scroll-100', 'resize+1', 'resize-1']
const SETTLE_MS = 300
const BASE_URL = 'http://localhost/'
const BASE_WIDTH = 1024
const BASE_HEIGHT = 768

// fake timers that leave the microtask and immediate queues real, so that
// promises (fetch, MSW) settle while time is controlled
const fakeTimers = () =>
  jest.useFakeTimers({
    now: FIXED_NOW,
    doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate', 'clearImmediate'],
  })

const flush = () => new Promise((resolve) => setImmediate(resolve))

// user-event on the fake clock. Between two pointer or key events the fake
// time moves by 0 ms, so the timers and React effects due by then run, as in a
// browser where a user never sends two events in one task (`delay: null`
// sends a whole typed string inside one task: the Select's input/value
// effects then never settle, which no browser can produce)
const userSetup = () =>
  userEvent.setup({
    delay: 0,
    advanceTimers: (ms) => jest.advanceTimersByTime(ms),
  })

const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex')

// long literals (data URIs, inline SVG, popper styles) are kept as their
// length and sha256 so the reference stays readable; equality is exact
const LONG_VALUE = 200
const literal = (value) =>
  value.length > LONG_VALUE
    ? `sha256:${sha256(value)}:${value.length}`
    : JSON.stringify(value)

// a mutation list longer than this is kept as count, sha256 and its head
const LONG_LIST = 16
const compactList = (lines) =>
  lines.length > LONG_LIST
    ? {
        count: lines.length,
        sha256: sha256(lines.join('\n')),
        head: lines.slice(0, 8),
      }
    : lines

// ---------- canonical DOM ----------
const elementChildren = (node) => Array.from(node.children || [])

// OD-28(c)(b) for the paths of c1-c4 (from the spike, 7.2.DU-21): while the
// census of a unit listed in e2e/fixtures/replaced-units.json runs, wrapper
// elements (div or span with no attribute but class, style and data-*) are no
// path step and no node: an element's path counts its position among the
// non-wrapper elements under its nearest non-wrapper ancestor, as the
// serialisation below writes them. The same rule applies to the package
// reference, so the paths of both trees line up when the elements that carry
// behaviour do.
// 7.2.DU-13: a replaced unit rendered by another unit (DataProviderLogo in
// SearchResult) gets the same rule below its root (with `self`, from its root
// element on), where the readers of e2e/ open it too; the other unit's
// elements are compared in full, and its serialisation leaves only those
// wrappers out.
// A `selfOnly` entry (7.2.DU-04 Card) opens no unit: only antd's class tokens
// of its own element are left out (attrs, mutations, withoutUnitWrappers).
let replacedMode = false
const NESTED_ROOTS = replacedUnits.units
  .filter((u) => !u.selfOnly)
  .map((u) => ({
    selector: u.root,
    self: !!u.self,
  }))
const TOKEN_ROOTS = replacedUnits.units
  .filter((u) => u.selfOnly)
  .map((u) => u.root)
const onTokenRoot = (el) =>
  !!el.matches && TOKEN_ROOTS.some((selector) => el.matches(selector))
const inNestedUnit = (el) =>
  NESTED_ROOTS.some(({ selector, self }) => {
    const from = self ? el : el.parentElement
    return !!(from && from.closest && from.closest(selector))
  })
const isWrapper = (el) =>
  el.nodeType === 1 &&
  (el.tagName === 'DIV' || el.tagName === 'SPAN') &&
  Array.from(el.attributes).every(
    (a) =>
      a.name === 'class' || a.name === 'style' || a.name.startsWith('data-')
  ) &&
  (replacedMode || inNestedUnit(el))
const flatChildren = (node) =>
  elementChildren(node).flatMap((c) => (isWrapper(c) ? flatChildren(c) : [c]))
const flatParent = (el) => {
  let p = el.parentElement
  while (p && p !== document.body && isWrapper(p)) p = p.parentElement
  return p
}

const pathOf = (node) => {
  if (!node || node === document.body) return 'body'
  if (node === document.documentElement) return 'html'
  if (node.nodeType !== 1) {
    // a text or comment node: its parent's path and its child index
    const parent = node.parentNode
    if (!parent) return '(detached)#text'
    const index = Array.from(parent.childNodes).indexOf(node)
    return `${pathOf(parent)}>#${index}`
  }
  // a wrapper: its nearest non-wrapper ancestor, marked
  if (isWrapper(node)) {
    const p = flatParent(node)
    return p ? `${pathOf(p)}>~${node.tagName.toLowerCase()}` : '(detached)'
  }
  const parts = []
  let n = node
  while (n && n !== document.body) {
    // flatParent and flatChildren are the plain ones where no wrapper is
    const parent = flatParent(n)
    if (!parent) return `(detached)${parts.length ? `>${parts.join('>')}` : ''}`
    const siblings = flatChildren(parent)
    parts.unshift(`${siblings.indexOf(n)}:${n.tagName.toLowerCase()}`)
    n = parent
  }
  return parts.join('>')
}

// 7.2.DU-03: an element of a replaced unit rendered by another unit (antd's
// Button in the Header, Select, ExpandableList and Cookies ports) keeps its
// class tokens but antd's own (its prefix `ant-` and its css-var class; the
// hash never reaches the element), as OD-28(c)(b) allows class tokens to
// change there; the design's and the app's tokens stay compared
const ANTD_CLASS_TOKEN = /^(ant-|css-var-)/
const withoutAntdTokens = (value) =>
  value
    .split(/\s+/)
    .filter((token) => token && !ANTD_CLASS_TOKEN.test(token))
    .join(' ')
const antdTokensOut = (el) => inNestedUnit(el) || onTokenRoot(el)
const attrs = (el) =>
  Array.from(el.attributes)
    .filter(
      (a) =>
        !(
          a.name === 'class' &&
          antdTokensOut(el) &&
          !withoutAntdTokens(a.value)
        )
    )
    .map((a) =>
      a.name === 'class' && antdTokensOut(el)
        ? `${a.name}=${literal(withoutAntdTokens(a.value))}`
        : `${a.name}=${literal(a.value)}`
    )
    .join(' ')

const serialize = (node, depth = 0, out = []) => {
  const pad = '  '.repeat(depth)
  for (const child of Array.from(node.childNodes)) {
    // a wrapper of a nested replaced unit: its children in its place
    if (child.nodeType === 1 && isWrapper(child)) serialize(child, depth, out)
    else if (child.nodeType === 1) {
      const a = attrs(child)
      out.push(`${pad}<${child.tagName.toLowerCase()}${a ? ` ${a}` : ''}>`)
      serialize(child, depth + 1, out)
    } else if (child.nodeType === 3) {
      if (child.data.length) out.push(`${pad}${literal(child.data)}`)
    } else if (child.nodeType === 8) out.push(`${pad}<!--${child.data}-->`)
  }
  return out
}

// OD-28(c)(b) (80 §0 item 2): a unit listed in e2e/fixtures/replaced-units.json
// (replaced by antd) is compared without wrappers, nesting, class, style and
// data-*: every node one level deep, div/span elements left with no attribute
// not written, whitespace-only text dropped. Tags, the other attributes, text
// and order stay compared. Empty list: every unit is serialised in full.
const REPLACED_DUS = new Set(
  replacedUnits.units.filter((u) => !u.selfOnly).map((u) => u.du)
)
const unitAttr = (n) => n !== 'class' && n !== 'style' && !n.startsWith('data-')
const serializeReplaced = (node, out = []) => {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 1) {
      const tag = child.tagName.toLowerCase()
      const a = Array.from(child.attributes)
        .filter((x) => unitAttr(x.name))
        .map((x) => `${x.name}=${literal(x.value)}`)
        .join(' ')
      if (!((tag === 'div' || tag === 'span') && !a))
        out.push(`  <${tag}${a ? ` ${a}` : ''}>`)
      serializeReplaced(child, out)
    } else if (child.nodeType === 3) {
      if (child.data.trim()) out.push(`  ${literal(child.data)}`)
    } else if (child.nodeType === 8) out.push(`  <!--${child.data}-->`)
  }
  return out
}

// the unit's DOM: everything in body (RTL's container first, then portals)
const unitDom = (unit) =>
  unit && REPLACED_DUS.has(unit.du)
    ? [`<unit ${unit.du}>`, ...serializeReplaced(document.body)]
    : serialize(document.body)

const unitElements = () =>
  Array.from(document.body.querySelectorAll('*')).filter(
    (el) => el !== document.body.firstElementChild && !isWrapper(el)
  )

const describeNode = (n) => {
  if (n.nodeType === 3) return `#text${JSON.stringify(n.data.slice(0, 40))}`
  if (n.nodeType === 8) return '#comment'
  if (n.nodeType !== 1) return `#node${n.nodeType}`
  const id = n.id ? `#${n.id}` : ''
  // a replaced unit: class tokens may change (OD-28(c)(b))
  if (replacedMode) return `${n.tagName.toLowerCase()}${id}`
  const cls = n.getAttribute('class')
    ? `.${n.getAttribute('class').trim().split(/\s+/).join('.')}`
    : ''
  return `${n.tagName.toLowerCase()}${id}${cls}`
}

// consecutive identical lines are kept once with their count
const runLength = (lines) => {
  const out = []
  let last = null
  let count = 0
  const push = () => {
    if (last !== null) out.push(count > 1 ? `${last} x${count}` : last)
  }
  for (const line of lines) {
    if (line === last) count += 1
    else {
      push()
      last = line
      count = 1
    }
  }
  push()
  return out
}

// 7.2.DU-03: antd's cssinjs sheets in <head> (a <style> with its cache
// attributes) come and go with the first and last mounted element of an antd
// component here, as jsdom has no extracted antd CSS; in the app the runtime
// injects no component sheet (styles/global/antd/extract-paths.json, pinned by
// T-805 c5 and T-802), so their records are framework details, not compared
const ANTD_SHEET_ATTRS = ['data-token-hash', 'data-cache-path', 'data-css-hash']
const isAntdSheet = (node) =>
  node.nodeType === 1 &&
  node.tagName === 'STYLE' &&
  ANTD_SHEET_ATTRS.some((a) => node.hasAttribute(a))
const isAntdSheetRecord = (r) =>
  isAntdSheet(r.target) ||
  (r.type === 'childList' &&
    r.addedNodes.length + r.removedNodes.length > 0 &&
    [...r.addedNodes, ...r.removedNodes].every(isAntdSheet))
// 7.2.DU-11: in the Popover census only, an aria-expanded write of the value
// the attribute already has (Tippy's setProps writes it on every render, the
// antd unit once) changes nothing and is not compared (AD-882): each record's
// new value is the next record's old value of that attribute, or its value now
let currentDu = null
const withoutNoopWrites = (records) => {
  if (currentDu !== 'DU-11') return records
  const now = new Map()
  const valueAfter = (r) => {
    let byName = now.get(r.target)
    if (!byName) {
      byName = new Map()
      now.set(r.target, byName)
    }
    if (!byName.has(r.attributeName)) {
      byName.set(
        r.attributeName,
        r.target.getAttribute ? r.target.getAttribute(r.attributeName) : null
      )
    }
    const after = byName.get(r.attributeName)
    byName.set(r.attributeName, r.oldValue)
    return after
  }
  const keep = new Array(records.length).fill(true)
  for (let i = records.length - 1; i >= 0; i -= 1) {
    const r = records[i]
    if (r.type === 'attributes' && r.attributeName === 'aria-expanded')
      keep[i] = valueAfter(r) !== r.oldValue
  }
  return records.filter((r, i) => keep[i])
}
const summarizeMutations = (records) =>
  runLength(
    withoutNoopWrites(records)
      .filter((r) => !isAntdSheetRecord(r))
      // a replaced unit: class, style and data-* may change (OD-28(c)(b))
      .filter(
        (r) =>
          !(
            (replacedMode ||
              (r.target.nodeType === 1 && inNestedUnit(r.target))) &&
            r.type === 'attributes' &&
            (r.attributeName === 'class' ||
              r.attributeName === 'style' ||
              r.attributeName.startsWith('data-'))
          )
      )
      .map((r) => {
        const target = pathOf(r.target)
        if (r.type === 'attributes') {
          let value =
            r.target.getAttribute && r.target.getAttribute(r.attributeName)
          // a selfOnly root (7.2.DU-04): its class without antd's tokens
          if (
            value != null &&
            r.attributeName === 'class' &&
            onTokenRoot(r.target)
          )
            value = withoutAntdTokens(value)
          return `attr ${target} ${r.attributeName}=${
            value == null ? '(removed)' : literal(value)
          }`
        }
        if (r.type === 'characterData')
          return `text ${target} ${literal(r.target.data)}`
        const added = Array.from(r.addedNodes).map(describeNode)
        const removed = Array.from(r.removedNodes).map(describeNode)
        return `child ${target}${added.length ? ` +[${added.join(', ')}]` : ''}${
          removed.length ? ` -[${removed.join(', ')}]` : ''
        }`
      })
  )

const FORM_ELEMENTS = 'input,select,textarea,button,fieldset,form,output'
const validity = () =>
  Array.from(document.querySelectorAll(FORM_ELEMENTS)).map(
    (el) => `${pathOf(el)}:${el.checkValidity() ? 'valid' : 'invalid'}`
  )

const focusPath = () => pathOf(document.activeElement)

// ---------- environment ----------
const cookieNames = () =>
  document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter(Boolean)

const clearCookies = () => {
  for (const name of cookieNames()) {
    document.cookie = `${name}=; Max-Age=0; path=/`
    document.cookie = `${name}=; Max-Age=0`
  }
}

const setWindowSize = (width, height = BASE_HEIGHT) => {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  })
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    writable: true,
    value: height,
  })
}

const setScroll = (y) => {
  for (const key of ['scrollY', 'pageYOffset']) {
    Object.defineProperty(window, key, {
      configurable: true,
      writable: true,
      value: y,
    })
  }
  document.documentElement.scrollTop = y
}

const resetEnvironment = () => {
  cleanup()
  // leftovers of portals (Modal's #modal-root is never removed, 60 §6 row 6)
  for (const el of Array.from(document.body.children)) el.remove()
  document.body.removeAttribute('style')
  document.body.removeAttribute('class')
  document.documentElement.removeAttribute('style')
  if (document.activeElement && document.activeElement !== document.body)
    document.activeElement.blur()
  window.history.replaceState(null, '', BASE_URL)
  clearCookies()
  setWindowSize(BASE_WIDTH)
  setScroll(0)
}

// ---------- logs ----------
const createLogs = () => ({
  network: [],
  pending: 0,
  nav: [],
  calls: [],
  console: [],
})

// the logs of the observation in progress live on the window: the window
// listeners below are installed once per jsdom window, while this module may
// be loaded once per module registry (every census runs in a fresh one)
const LOGS = '__t417CurrentLogs'
const logsNow = () => window[LOGS] || null
const setLogs = (logs) => {
  window[LOGS] = logs
}

const GUARDS = '__t417Guards'
const ATTACHED = '__t417Attached'

const installWindowGuards = () => {
  // registered once per test file (jsdom window lives per file)
  if (window[GUARDS]) return
  window[GUARDS] = true
  // jsdom has no scrollIntoView (the Select calls it on ArrowDown,
  // use-options.js:125): a browser scrolls, here the call is recorded
  if (typeof Element.prototype.scrollIntoView !== 'function') {
    // eslint-disable-next-line func-names
    Element.prototype.scrollIntoView = function (...args) {
      if (logsNow()) {
        logsNow().calls.push(
          `scrollIntoView ${pathOf(this)} ${JSON.stringify(args)}`
        )
      }
    }
  }
  window.addEventListener('click', (event) => {
    const anchor =
      event.target && event.target.closest && event.target.closest('a[href]')
    if (!anchor || event.defaultPrevented) return
    if (logsNow()) {
      logsNow().nav.push(
        `navigate ${anchor.href}${
          anchor.target ? ` target=${anchor.target}` : ''
        }${anchor.hasAttribute('download') ? ' download' : ''}`
      )
    }
    event.preventDefault()
  })
  window.addEventListener('submit', (event) => {
    if (event.defaultPrevented) return
    const form = event.target
    if (logsNow()) {
      logsNow().nav.push(
        `submit ${pathOf(form)} ${(
          form.getAttribute('method') || 'get'
        ).toLowerCase()} ${form.action}`
      )
    }
    event.preventDefault()
  })
}

const attachNetwork = (server) => {
  if (!server || server[ATTACHED]) return
  server[ATTACHED] = true
  server.events.on('request:start', ({ request }) => {
    const logs = logsNow()
    if (!logs) return
    logs.pending += 1
    logs.network.push(
      `${request.method} ${request.url} credentials=${request.credentials}`
    )
  })
  const done = () => {
    const logs = logsNow()
    if (logs && logs.pending > 0) logs.pending -= 1
  }
  server.events.on('response:mocked', done)
  server.events.on('response:bypass', done)
  server.events.on('request:unhandled', done)
}

const REACT_DEV_WARNING =
  /^(In HTML, |<\w+> cannot (contain|be a descendant of) |Accessing element\.ref was removed in React 19)/

const captureConsole = (logs) => {
  const spies = ['error', 'warn', 'log', 'info'].map((level) =>
    jest.spyOn(console, level).mockImplementation((...args) => {
      const text = util
        .format(
          ...args.map((a) =>
            a instanceof Error ? `${a.name}: ${a.message}` : a
          )
        )
        .split('\n')[0]
      // React development-build warnings are deduplicated per module
      // instance and absent from production builds: not behaviour, not
      // recorded (the tests that need one assert it directly)
      if (/^Warning: /.test(text)) return
      // React 19 prints the same development warnings without the prefix
      if (REACT_DEV_WARNING.test(text)) return
      logs.console.push(`${level} ${text}`)
    })
  )
  return () => spies.forEach((s) => s.mockRestore())
}

// ---------- settling ----------
const settle = async (logs, ms = SETTLE_MS) => {
  // timers fire in order with the microtasks between them
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms)
  })
  for (let i = 0; i < 50 && logs.pending > 0; i++) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await flush()
      await jest.advanceTimersByTimeAsync(0)
    })
  }
  // effects of the last answers
  await act(async () => {
    await flush()
  })
}

// ---------- rendering a state ----------
const makeCtx = (logs, user) => ({
  user,
  spy:
    (name) =>
    (...args) => {
      logs.calls.push(
        `${name}(${args
          .map((a) =>
            a && typeof a === 'object' && 'type' in a && 'target' in a
              ? `event:${a.type}`
              : JSON.stringify(a)
          )
          .join(', ')})`
      )
    },
  byRole: (role, options) => screen.getByRole(role, options),
})

const mountState = async (unit, stateName, impl, { server } = {}) => {
  resetEnvironment()
  installWindowGuards()
  attachNetwork(server)
  for (const c of (unit.cookies && unit.cookies[stateName]) || [])
    document.cookie = `${c}; path=/`
  const logs = createLogs()
  setLogs(logs)
  const restoreConsole = captureConsole(logs)
  const user = userSetup()
  const ctx = makeCtx(logs, user)
  const element = unit.states[stateName](impl.components, ctx)
  let view
  await act(async () => {
    view = render(element)
  })
  await settle(logs)
  return { view, logs, ctx, user, restoreConsole }
}

const unmountState = async (mounted) => {
  await act(async () => {
    mounted.view.unmount()
  })
  mounted.restoreConsole()
  setLogs(null)
  resetEnvironment()
}

const resetLogs = (logs) => {
  logs.network.length = 0
  logs.nav.length = 0
  logs.calls.length = 0
  logs.console.length = 0
}

// one observation: action() runs, the environment settles, the deltas are
// returned in a compact object (empty keys omitted)
const observe = async (mounted, action) => {
  const { logs } = mounted
  const before = {
    url: window.location.href,
    focus: focusPath(),
    validity: validity(),
    cookies: document.cookie,
  }
  resetLogs(logs)
  // records are delivered to the callback in a microtask: keep them all
  const records = []
  const observer = new MutationObserver((list) => records.push(...list))
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeOldValue: true,
    characterData: true,
  })
  let error = null
  try {
    await action()
  } catch (e) {
    error = `${e.name}: ${String(e.message).split('\n')[0]}`
  }
  await settle(logs)
  records.push(...observer.takeRecords())
  const mutations = summarizeMutations(records)
  observer.disconnect()
  const after = {
    url: window.location.href,
    focus: focusPath(),
    validity: validity(),
    cookies: document.cookie,
  }
  const out = {}
  if (mutations.length) out.m = compactList(mutations)
  if (after.focus !== before.focus) out.f = after.focus
  if (after.url !== before.url) out.u = after.url
  if (logs.nav.length) out.nav = [...logs.nav]
  if (logs.network.length) out.n = [...logs.network]
  const changed = after.validity.filter((v, i) => v !== before.validity[i])
  if (changed.length || after.validity.length !== before.validity.length)
    out.v = after.validity
  if (after.cookies !== before.cookies) out.k = after.cookies
  if (logs.calls.length) out.c = [...logs.calls]
  if (logs.console.length) out.log = [...logs.console]
  if (error) out.e = error
  return out
}

const interact = (mounted, el, kind) => {
  const { user } = mounted
  if (kind === 'click') return user.click(el)
  if (kind === 'dblclick') return user.dblClick(el)
  if (kind === 'hover') return user.hover(el)
  if (kind === 'focus') {
    return act(async () => {
      if (typeof el.focus === 'function') el.focus()
    })
  }
  return (async () => {
    await act(async () => {
      if (typeof el.focus === 'function') el.focus()
    })
    await user.keyboard(KEYS[kind])
  })()
}

const elementAt = (path) => {
  if (path === 'body') return document.body
  let node = document.body
  for (const part of path.split('>')) {
    const [index, tag] = part.split(':')
    node = flatChildren(node)[Number(index)]
    if (!node || node.tagName.toLowerCase() !== tag) return null
  }
  return node
}

const compact = (obs) => (Object.keys(obs).length ? obs : '-')

// static part of a state: DOM after mount and the requests made by mounting
const staticCensus = async (unit, stateName, impl, opts) => {
  const mounted = await mountState(unit, stateName, impl, opts)
  const out = {
    dom: unitDom(unit),
    mount: compact({
      ...(mounted.logs.network.length ? { n: [...mounted.logs.network] } : {}),
      ...(mounted.logs.console.length
        ? { log: [...mounted.logs.console] }
        : {}),
      ...(validity().length ? { v: validity() } : {}),
      ...(document.cookie ? { k: document.cookie } : {}),
      f: focusPath(),
    }),
    nodes: unitElements().map(pathOf),
  }
  await unmountState(mounted)
  return out
}

// interactions of one node with equal observations share one key
// ("click,dblclick"); quiet interactions are left out, quiet nodes listed
const groupNode = (byKind) => {
  const groups = new Map()
  for (const kind of INTERACTIONS) {
    const obs = byKind[kind]
    if (obs !== '-') {
      const key = JSON.stringify(obs)
      if (!groups.has(key)) groups.set(key, { kinds: [], obs })
      groups.get(key).kinds.push(kind)
    }
  }
  return Object.fromEntries(
    [...groups.values()].map(({ kinds, obs }) => [kinds.join(','), obs])
  )
}

// c2: every node x every interaction, each on a fresh render
const interactionCensus = async (unit, stateName, impl, opts, nodes) => {
  const quiet = []
  const active = {}
  for (const path of nodes) {
    const byKind = {}
    for (const kind of INTERACTIONS) {
      // eslint-disable-next-line no-await-in-loop
      const mounted = await mountState(unit, stateName, impl, opts)
      const el = elementAt(path)
      let obs
      if (!el) obs = { e: 'node not found after a fresh render' }
      else {
        // eslint-disable-next-line no-await-in-loop
        obs = await observe(mounted, () => interact(mounted, el, kind))
      }
      byKind[kind] = compact(obs)
      // eslint-disable-next-line no-await-in-loop
      await unmountState(mounted)
    }
    const grouped = groupNode(byKind)
    if (Object.keys(grouped).length) active[path] = grouped
    else quiet.push(path)
  }
  return { quiet, active }
}

const windowEvent = async (kind) => {
  if (kind === 'blur') {
    // the window loses focus: the focused element gets blur/focusout, then
    // the window gets blur (document.activeElement is kept)
    await act(async () => {
      const active = document.activeElement
      if (active && active !== document.body) {
        active.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }))
        active.dispatchEvent(
          new FocusEvent('focusout', { bubbles: true, relatedTarget: null })
        )
      }
      window.dispatchEvent(new FocusEvent('blur'))
    })
    return
  }
  if (kind === 'scroll-100') {
    await act(async () => {
      setScroll(100)
      document.dispatchEvent(new Event('scroll', { bubbles: true }))
    })
    return
  }
  const delta = kind === 'resize+1' ? 1 : -1
  await act(async () => {
    setWindowSize(BASE_WIDTH + delta, BASE_HEIGHT + delta)
    window.dispatchEvent(new Event('resize'))
  })
}

// c4: overlay open, then each window event on a fresh render
const overlayCensus = async (unit, impl, opts) => {
  const { state, open, kind } = unit.overlay
  const result = { kind, state }
  {
    const mounted = await mountState(unit, state, impl, opts)
    result.open = compact(await observe(mounted, () => open(mounted.ctx)))
    result.openDom = unitDom(unit)
    await unmountState(mounted)
  }
  for (const event of WINDOW_EVENTS) {
    // eslint-disable-next-line no-await-in-loop
    const mounted = await mountState(unit, state, impl, opts)
    // eslint-disable-next-line no-await-in-loop
    await observe(mounted, () => open(mounted.ctx))
    // eslint-disable-next-line no-await-in-loop
    const obs = await observe(mounted, () => windowEvent(event))
    // c4 aspects: DOM mutations, focus, network (plus callbacks, console and
    // errors, which would be behaviour changes too)
    const kept = {}
    for (const key of ['m', 'f', 'n', 'c', 'log', 'e'])
      if (obs[key]) kept[key] = obs[key]
    result[event] = compact(kept)
    // eslint-disable-next-line no-await-in-loop
    await unmountState(mounted)
  }
  return result
}

// the whole census of one unit, always in this order (states in their
// declaration order: static part, then interactions; then the overlay)
const unitCensusOf = async (unit, impl, opts) => {
  const states = {}
  for (const name of Object.keys(unit.states)) {
    // eslint-disable-next-line no-await-in-loop
    states[name] = await staticCensus(unit, name, impl, opts)
  }
  for (const name of Object.keys(unit.states)) {
    // eslint-disable-next-line no-await-in-loop
    states[name].interactions = await interactionCensus(
      unit,
      name,
      impl,
      opts,
      states[name].nodes
    )
  }
  const overlay = unit.overlay ? await overlayCensus(unit, impl, opts) : null
  return { du: unit.du, name: unit.name, states, overlay }
}

const unitCensus = async (unit, impl, opts) => {
  replacedMode = REPLACED_DUS.has(unit.du)
  currentDu = replacedMode ? unit.du : null
  try {
    return await unitCensusOf(unit, impl, opts)
  } finally {
    replacedMode = false
    currentDu = null
  }
}

// a copy of `node` without the wrappers of nested replaced units (their
// children in their place), for the outerHTML checks of T-417
const withoutUnitWrappers = (node) => {
  const copy = node.cloneNode(true)
  const host = document.createElement('div')
  host.appendChild(copy)
  // the roots match in the document only: mark the wrappers there first
  const marks = Array.from(node.querySelectorAll('div,span')).map(isWrapper)
  // and antd's class tokens of a nested unit's elements (7.2.DU-03)
  const units = [node, ...node.querySelectorAll('*')].map(antdTokensOut)
  ;[copy, ...copy.querySelectorAll('*')].forEach((el, i) => {
    if (!units[i] || !el.hasAttribute('class')) return
    const value = withoutAntdTokens(el.getAttribute('class'))
    if (value) el.setAttribute('class', value)
    else el.removeAttribute('class')
  })
  Array.from(copy.querySelectorAll('div,span'))
    .filter((el, i) => marks[i])
    .forEach((el) => el.replaceWith(...Array.from(el.childNodes)))
  return host.firstChild
}

// the same for a markup string (renderToStaticMarkup): antd's class tokens
// out of every class attribute; only an antd element carries them (a class
// attribute without one stays as it is, e.g. the design's "undefined ")
const markupWithoutAntdTokens = (html) =>
  html.replace(/ class="([^"]*)"/g, (m, value) => {
    if (!value.split(/\s+/).some((token) => ANTD_CLASS_TOKEN.test(token)))
      return m
    const kept = withoutAntdTokens(value)
    return kept ? ` class="${kept}"` : ''
  })

module.exports = {
  sha256,
  withoutUnitWrappers,
  markupWithoutAntdTokens,
  installWindowGuards,
  attachNetwork,
  setLogs,
  createLogs,
  unitCensus,
  windowEvent,
  INTERACTIONS,
  WINDOW_EVENTS,
  SETTLE_MS,
  fakeTimers,
  userSetup,
  flush,
  pathOf,
  serialize,
  unitDom,
  mountState,
  unmountState,
  observe,
  settle,
  staticCensus,
  interactionCensus,
  overlayCensus,
  resetEnvironment,
  React,
}

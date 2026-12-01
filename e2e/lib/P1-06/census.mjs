// P1-06 in-page census functions (T-739, T-805). Each export runs inside the page through page.evaluate or
// page.addInitScript, so it is self-contained apart from window.__p106, which installHelpers defines.
//
// Element set: <html>, <body> and every element below <body> (the #__next tree and the portals the modals
// render into <body>), except head-only and non-rendered tags (script, style, link, meta, noscript,
// template). Element key: the DOM path from <html>, one `tag[n]` per level with n = the 1-based position among
// siblings of the same tag (`body[1]/div[1]/div[2]/header[1]`). Values that hold a URL of the test stack
// (its ports change per run) have the stack origin replaced by `<stack>`. The other normalisations are the
// OD-28(c)(b) replaced-unit rules (40 §1 Styles row, e2e/fixtures/replaced-units.mjs; no-ops while the list is
// empty), applied where a census passes `units`:
//   - keys: below a unit's root or portal element (the boundary, which keeps its own path) an element is keyed
//     `<boundary path>/<DU-nn>/<tag>[n]`, n = its ordinal among the boundary's non-wrapper descendants of that
//     tag in document order, so added or re-nested wrappers move no key. A `self` entry's root is the unit's
//     own element (its tag may differ between the trees): it and its descendants are keyed under its parent,
//     `<parent path>/<DU-nn>/<tag>[n]`, it may be a wrapper itself, and it is no sibling step of its parent's
//     other children, which keep their B0 keys and are compared as outside any unit. A `selfOnly` entry opens
//     no unit here: its element and what it holds keep their keys and every rule of the census (no antd style;
//     its class is not read);
//   - wrappers: a descendant with computed `display: contents`, no non-blank text node of its own and no
//     generated ::before / ::after content. It has no box and shows nothing itself; whatever it passes down by
//     inheritance is compared on its descendants. c1 leaves wrappers out; c3 keeps a wrapper whose
//     transition-* / animation-* values differ from the base (and every motion event on one) under
//     `<boundary path>/<DU-nn>/~<tag>`, so motion on a wrapper still fails;
//   - below a boundary antd's --ant-* custom properties and a transform-origin that changes nothing on the
//     settled element (it at most translates) are not compared (styleOf); c3 records the transform-origin of
//     every motion event and running animation below a boundary instead, so a motion from another origin fails;
//   - a unit entry with `rcPortalDefault` (true = 1, or a count) leaves out that many empty, attribute-less
//     <div> children of <body>, the last ones (the unused default container of @rc-component/portal), in
//     every key (walk, keyOf, pathOf with `units`); one more such <div> is kept and still differs from B0;
//   - antd's hashed keyframes (`css-<hash>-<name>` in antd's own <style> elements, OD-28(c)(a)): an
//     animation name that refers to one is replaced by the name of a non-antd @keyframes rule with the same
//     keyframes (key text and declarations), else by `antd-keyframes(<name>:<digest of its keyframes>)`, so
//     what it animates is compared and a different animation still differs from B0.

export function installHelpers() {
  if (window.__p106) return
  const SKIP = new Set([
    'head',
    'script',
    'style',
    'link',
    'meta',
    'noscript',
    'template',
    'title',
    'base',
  ])
  // with `units`, the rc-portal containers of rcPortalDefault (rcSkips) are not counted among <body>'s children
  const pathOf = (el, units) => {
    if (!el || el.nodeType !== 1) return null
    if (el === document.documentElement) return 'html'
    const skip = rcSkips(units)
    const parts = []
    for (
      let e = el;
      e && e.nodeType === 1 && e !== document.documentElement;
      e = e.parentElement
    ) {
      let i = 1
      for (let s = e.previousElementSibling; s; s = s.previousElementSibling)
        if (s.tagName === e.tagName && !skip.has(s) && !selfUnitOf(s, units))
          i += 1
      parts.unshift(`${e.tagName.toLowerCase()}[${i}]`)
    }
    return parts.join('/')
  }
  // OD-28(c)(b): the replaced unit an element opens (its root or a portal element), and wrappers below it
  const unitOf = (el, units) => {
    for (const u of units || [])
      if (
        (!u.self && !u.selfOnly && el.matches(u.root)) ||
        (u.portals || []).some((s) => el.matches(s))
      )
        return u.du
    return null
  }
  // a `self` entry: the element is the unit's own root (keyed under its parent, see the header)
  function selfUnitOf(el, units) {
    for (const u of units || [])
      if (u.self && !u.selfOnly && el.matches(u.root)) return u.du
    return null
  }
  const generates = (el, pe) => {
    const c = getComputedStyle(el, pe).getPropertyValue('content')
    return !!c && c !== 'none' && c !== 'normal'
  }
  const isWrapper = (el) => {
    if (getComputedStyle(el).display !== 'contents') return false
    for (const n of el.childNodes)
      if (n.nodeType === 3 && n.data.trim()) return false
    return !generates(el, '::before') && !generates(el, '::after')
  }
  // a unit entry with `rcPortalDefault`: an attribute-less, empty <div> child of <body> is that unit's unused
  // default portal container (@rc-component/portal useDom appends one also for getContainer={false}); it holds
  // nothing and is left out, its siblings keep their B0 ordinals. Only as many as the entries allow (true = 1,
  // or a number), the last ones in <body>; any further such <div> is kept and compared
  const rcSkips = (units) => {
    let n = 0
    for (const u of units || [])
      n += u.rcPortalDefault === true ? 1 : Number(u.rcPortalDefault) || 0
    if (!n || !document.body) return new Set()
    const empty = [...document.body.children].filter(
      (c) =>
        c.localName === 'div' &&
        c.attributes.length === 0 &&
        c.childNodes.length === 0
    )
    return new Set(empty.slice(-n))
  }
  // [element, path] in document order; with `units`, elements below a replaced unit's boundary are keyed by
  // unit and ordinal, and wrappers there are left out (`wrappers: true`: kept, marked by a third item)
  const walk = (root, { units = [], wrappers = false } = {}) => {
    const out = []
    const skip = rcSkips(units)
    const visit = (el, path, unit) => {
      if (unit && isWrapper(el)) {
        if (wrappers)
          out.push([el, `${unit.at}/<${unit.du}>/~${el.localName}`, true])
      } else out.push([el, path])
      let inner = unit
      if (!unit && units.length) {
        const du = unitOf(el, units)
        if (du) inner = { du, at: path, counts: {} }
      }
      const counts = {}
      for (const c of el.children) {
        const tag = c.tagName.toLowerCase()
        // the empty container @rc-component/portal appends to <body> even when the unit renders inline
        if (skip.has(c)) continue
        const self = !inner && units.length ? selfUnitOf(c, units) : null
        if (self) {
          const unit = { du: self, at: path, counts: {} }
          if (!isWrapper(c)) unit.counts[tag] = 1
          visit(c, `${path}/<${self}>/${tag}[1]`, unit)
          continue
        }
        counts[tag] = (counts[tag] || 0) + 1
        if (SKIP.has(tag)) continue
        if (inner) {
          if (!isWrapper(c)) inner.counts[tag] = (inner.counts[tag] || 0) + 1
          visit(
            c,
            `${inner.at}/<${inner.du}>/${tag}[${inner.counts[tag]}]`,
            inner
          )
        } else visit(c, `${path}/${tag}[${counts[tag]}]`, null)
      }
    }
    if (root) {
      visit(root, pathOf(root, units), null)
      return out
    }
    out.push([document.documentElement, 'html'])
    if (document.body) visit(document.body, pathOf(document.body, units), null)
    return out
  }
  // the key of one element as walk(null, { units, wrappers: true }) writes it (motion events)
  const keyOf = (el, units) => {
    if (!el || el.nodeType !== 1) return null
    if (units && units.length) {
      let boundary = null
      let self = false
      for (let e = el; e; e = e.parentElement)
        if (e !== el && unitOf(e, units)) {
          boundary = e
          self = false
        } else if (selfUnitOf(e, units)) {
          boundary = e
          self = true
        }
      if (boundary) {
        const du = self ? selfUnitOf(boundary, units) : unitOf(boundary, units)
        const at = pathOf(self ? boundary.parentElement : boundary, units)
        const tag = el.localName
        if (isWrapper(el)) return `${at}/<${du}>/~${tag}`
        let n = 0
        const below = [...boundary.querySelectorAll(tag)]
        if (self && boundary.localName === tag) below.unshift(boundary)
        for (const d of below) {
          if (!isWrapper(d)) n += 1
          if (d === el) break
        }
        return `${at}/<${du}>/${tag}[${n}]`
      }
    }
    return pathOf(el, units)
  }
  // antd's hashed keyframes -> what they animate (OD-28(c)(b)); a map built once per census
  const HASHED = /^css-[0-9a-z]+-([A-Za-z_][\w-]*)$/
  const keyframesBody = (r) =>
    [...r.cssRules].map((k) => `${k.keyText}{${k.style.cssText}}`).join('')
  const digest = (str) => {
    let x = 0x811c9dc5
    for (let i = 0; i < str.length; i += 1) {
      x ^= str.charCodeAt(i)
      x = Math.imul(x, 0x01000193) >>> 0
    }
    return x.toString(16).padStart(8, '0')
  }
  const keyframesNames = (antdAttrs) => {
    const isAntd = (n) =>
      !!n &&
      n.tagName === 'STYLE' &&
      (antdAttrs || []).some((a) => n.hasAttribute(a))
    const own = new Map()
    const hashed = []
    const visit = (rs, antd) => {
      for (let i = 0; i < rs.length; i += 1) {
        const r = rs[i]
        if (r.constructor.name === 'CSSKeyframesRule') {
          if (antd && HASHED.test(r.name)) hashed.push(r)
          else if (!antd && !own.has(keyframesBody(r)))
            own.set(keyframesBody(r), r.name)
        } else if (r.cssRules) visit(r.cssRules, antd)
      }
    }
    for (const s of [
      ...document.styleSheets,
      ...(document.adoptedStyleSheets || []),
    ])
      try {
        visit(s.cssRules, isAntd(s.ownerNode))
      } catch {
        // cross-origin sheets hold no app keyframes
      }
    const map = new Map()
    for (const r of hashed) {
      const body = keyframesBody(r)
      map.set(
        r.name,
        own.get(body) ||
          `antd-keyframes(${HASHED.exec(r.name)[1]}:${digest(body)})`
      )
    }
    return map
  }
  let animationNames = new Map()
  const animationName = (v) =>
    animationNames.size
      ? v
          .split(/,\s*/)
          .map((n) => animationNames.get(n) || n)
          .join(', ')
      : v
  let origins = []
  const norm = (v) => {
    let s = v
    for (const o of origins) s = s.split(o).join('<stack>')
    return s
  }
  // every property name getComputedStyle enumerates for the element (longhands and custom properties) minus
  // the exclusions, sorted by name, with its value
  // `unit`: the element is below a replaced unit's boundary (OD-28(c)(b)): antd's --ant-* custom properties
  // (its token variables; their used values show in the properties that read them) and a transform-origin
  // that changes nothing are not compared. The origin changes nothing when the element only translates:
  // rotate, scale and offset-path none and transform none or a pure translation (matrix(1, 0, 0, 1, x, y) or
  // its matrix3d form), since origin * T * origin^-1 = T for a translation T.
  const TRANSLATION =
    /^(none|matrix\(1, 0, 0, 1, [^,]+, [^,]+\)|matrix3d\(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, [^,]+, [^,]+, [^,]+, 1\))$/
  const styleOf = (el, exclude, pseudo, unit = false) => {
    const cs = getComputedStyle(el, pseudo || null)
    const idle =
      unit &&
      ['rotate', 'scale', 'offset-path'].every(
        (n) => cs.getPropertyValue(n) === 'none'
      ) &&
      TRANSLATION.test(cs.getPropertyValue('transform'))
    const names = []
    for (let i = 0; i < cs.length; i += 1)
      if (
        !exclude.has(cs[i]) &&
        !(unit && cs[i].startsWith('--ant-')) &&
        !(idle && cs[i] === 'transform-origin')
      )
        names.push(cs[i])
    names.sort()
    const o = {}
    for (const n of names)
      o[n] =
        n === 'animation-name'
          ? animationName(norm(cs.getPropertyValue(n)))
          : norm(cs.getPropertyValue(n))
    return o
  }
  const pseudoContent = (el) => {
    const out = {}
    for (const pe of ['::before', '::after']) {
      const c = norm(getComputedStyle(el, pe).getPropertyValue('content'))
      if (c && c !== 'none' && c !== 'normal') out[pe] = c
    }
    return out
  }
  // base (the most frequent value of each property over the elements; ties: the smaller JSON string; a
  // property an element does not enumerate counts as null) and per-object deltas against it
  const compress = (objects, weights) => {
    const counts = new Map()
    const names = new Set()
    objects.forEach((o) => Object.keys(o).forEach((n) => names.add(n)))
    objects.forEach((o, i) => {
      for (const n of names) {
        const v = n in o ? o[n] : null
        if (!counts.has(n)) counts.set(n, new Map())
        const m = counts.get(n)
        const k = JSON.stringify(v)
        m.set(k, (m.get(k) || 0) + (weights ? weights[i] : 1))
      }
    })
    const base = {}
    for (const n of [...names].sort()) {
      const best = [...counts.get(n)].sort((a, b) =>
        b[1] !== a[1] ? b[1] - a[1] : a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0
      )[0][0]
      const v = JSON.parse(best)
      if (v !== null) base[n] = v
    }
    const deltas = objects.map((o) => {
      const d = {}
      for (const n of [...names].sort()) {
        const v = n in o ? o[n] : null
        const b = n in base ? base[n] : null
        if (v !== b) d[n] = v
      }
      return d
    })
    return { base, deltas, properties: names.size }
  }
  window.__p106 = {
    SKIP,
    pathOf,
    walk,
    keyOf,
    isWrapper,
    animationName,
    setAnimationNames: (antdAttrs) => {
      animationNames = keyframesNames(antdAttrs)
    },
    norm,
    styleOf,
    pseudoContent,
    compress,
    setOrigins: (o) => {
      origins = o
    },
    forced: [],
    forcedBase: [],
  }
}

// T-805 c1: computed-style census. Distinct style objects become profiles (first appearance in document
// order); each element line is `<path> <profile>` plus the `content` of ::before / ::after when it generates
// one (not none / normal).
// Replaced units (`units`, OD-28(c)(b)): keyed by unit and ordinal, wrappers left out, antd's hashed keyframes
// named by what they animate (`antdAttrs`; see the head of this file).
export function styleCensus({ exclude, origins, units = [], antdAttrs = [] }) {
  const h = window.__p106
  h.setOrigins(origins)
  h.setAnimationNames(antdAttrs)
  const ex = new Set(exclude)
  const index = new Map()
  const profiles = []
  const weights = []
  const elements = []
  for (const [el, path] of h.walk(null, { units })) {
    const o = h.styleOf(el, ex, null, path.includes('/<'))
    const key = JSON.stringify(o)
    let i = index.get(key)
    if (i === undefined) {
      i = profiles.length
      index.set(key, i)
      profiles.push(o)
      weights.push(0)
    }
    weights[i] += 1
    let line = `${path} ${i}`
    const pc = h.pseudoContent(el)
    for (const pe of Object.keys(pc)) line += ` ${pe}=${pc[pe]}`
    elements.push(line)
  }
  const { base, deltas, properties } = h.compress(profiles, weights)
  return { properties, base, profiles: deltas, elements }
}

// T-739 c1: geometry census, one line per element: `<path> <display> <visibility> <x> <y> <width> <height>`
// (getBoundingClientRect at scroll position 0, 0: document coordinates). With `units` the replaced-unit keys
// and the wrapper rule of the head of this file apply (a wrapper has no box: display: contents, 0 0 0 0).
export function geometryCensus({ units = [] } = {}) {
  const h = window.__p106
  const elements = []
  for (const [el, path] of h.walk(null, { units })) {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    elements.push(
      `${path} ${cs.display} ${cs.visibility} ${r.x} ${r.y} ${r.width} ${r.height}`
    )
  }
  const d = document.documentElement
  return {
    viewport: { width: window.innerWidth, height: window.innerHeight },
    document: {
      clientWidth: d.clientWidth,
      scrollWidth: d.scrollWidth,
      scrollHeight: d.scrollHeight,
    },
    scroll: { x: window.scrollX, y: window.scrollY },
    elements,
  }
}

// T-739 c2: elements whose box reaches past the right edge of the viewport (the cause of a horizontal
// overflow), rendered ones only, with their right edge; `units` as in geometryCensus
export function overflowCensus({ units = [] } = {}) {
  const h = window.__p106
  const W = document.documentElement.clientWidth
  const out = []
  for (const [el, path] of h.walk(null, { units })) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) continue
    if (r.right > W) out.push(`${path} ${r.right}`)
  }
  return {
    clientWidth: W,
    scrollWidth: document.documentElement.scrollWidth,
    elements: out,
  }
}

// T-805 c2: the elements whose pseudo-classes are forced: rendered elements that are interactive by tag or
// role, or the outermost element of a pointer-cursor area (cursor: pointer, its parent not)
export function markInteractive() {
  const h = window.__p106
  const ROLES = new Set([
    'button',
    'link',
    'checkbox',
    'radio',
    'option',
    'menuitem',
    'tab',
    'switch',
    'combobox',
    'textbox',
    'slider',
    'presentation',
  ])
  const TAGS = new Set([
    'a',
    'button',
    'input',
    'select',
    'textarea',
    'summary',
    'label',
  ])
  const picked = []
  for (const [el, path] of h.walk()) {
    if (!el.getClientRects().length) continue
    const tag = el.tagName.toLowerCase()
    const role = el.getAttribute('role')
    const byTag =
      (TAGS.has(tag) && (tag !== 'a' || el.hasAttribute('href'))) ||
      el.hasAttribute('tabindex') ||
      (role && ROLES.has(role))
    const cursor = getComputedStyle(el).cursor === 'pointer'
    const parentCursor =
      el.parentElement &&
      getComputedStyle(el.parentElement).cursor === 'pointer'
    if (byTag || (cursor && !parentCursor)) picked.push([el, path])
  }
  h.forced = picked.map(([el]) => el)
  h.forcedBase = []
  return picked.map(([, path]) => path)
}

// the subtree snapshot of forced element i: '.' = the element, './a[1]/span[2]' = a descendant (at most
// 400 nodes), each with its full style and the content of ::before / ::after
export function forcedSnapshot({ i, exclude, origins, store }) {
  const h = window.__p106
  h.setOrigins(origins)
  const ex = new Set(exclude)
  const root = h.forced[i]
  const snap = {}
  const nodes = h.walk(root).slice(0, 400)
  const rootPath = h.pathOf(root)
  for (const [el, path] of nodes) {
    const rel = path === rootPath ? '.' : `.${path.slice(rootPath.length)}`
    const o = h.styleOf(el, ex)
    const pc = h.pseudoContent(el)
    for (const pe of Object.keys(pc)) o[`${pe} content`] = pc[pe]
    snap[rel] = o
  }
  if (store) {
    h.forcedBase[i] = snap
    return null
  }
  const base = h.forcedBase[i] || {}
  const delta = {}
  for (const rel of Object.keys(snap)) {
    const a = snap[rel]
    const b = base[rel] || {}
    const d = {}
    for (const n of Object.keys(a)) if (a[n] !== b[n]) d[n] = a[n]
    for (const n of Object.keys(b)) if (!(n in a)) d[n] = null
    if (Object.keys(d).length) delta[rel] = d
  }
  for (const rel of Object.keys(base))
    if (!(rel in snap)) delta[rel] = { '(node)': null }
  return delta
}

// T-805 c3: motion event recorder, installed before any page script (page.addInitScript): every
// transitionrun and animationstart with the target's path, the property or animation name and the pseudo
// element (and the target itself, see motionPhase). A run or start is what "motion happened" means here;
// end/cancel counts depend on frame timing. With `units` (OD-28(c)(b)) the target is keyed as the census keys it
// (window.__p106.keyOf, installHelpers runs first), at the time of the event; for a target below a unit's
// boundary an animation, or a transition of transform, scale or rotate, also records the target's computed
// transform-origin at that time (c1 does not compare it on a settled element that only translates).
export function installMotionRecorder({ units = [] } = {}) {
  if (window.__p106motion) return
  const rec = { events: [] }
  window.__p106motion = rec
  const keyed = (el) =>
    units.length && window.__p106 ? window.__p106.keyOf(el, units) : null
  const pathOf = (el) => {
    if (!el || el.nodeType !== 1) return null
    if (el === document.documentElement) return 'html'
    const parts = []
    for (
      let e = el;
      e && e.nodeType === 1 && e !== document.documentElement;
      e = e.parentElement
    ) {
      let i = 1
      for (let s = e.previousElementSibling; s; s = s.previousElementSibling)
        if (s.tagName === e.tagName) i += 1
      parts.unshift(`${e.tagName.toLowerCase()}[${i}]`)
    }
    return parts.join('/')
  }
  const on = (type) =>
    document.addEventListener(
      type,
      (e) => {
        const path = keyed(e.target) || pathOf(e.target)
        const origin =
          !!path &&
          path.includes('/<') &&
          (!!e.animationName ||
            ['transform', 'scale', 'rotate'].includes(e.propertyName))
            ? getComputedStyle(
                e.target,
                e.pseudoElement || null
              ).getPropertyValue('transform-origin')
            : ''
        rec.events.push({
          type,
          path,
          name: e.propertyName || e.animationName || '',
          animation: !!e.animationName,
          pseudo: e.pseudoElement || '',
          origin,
          target: e.target,
        })
      },
      true
    )
  on('transitionrun')
  on('animationstart')
}

// T-805 c3: one phase of a state change: the motion events since the last phase (distinct, sorted), the
// animations still running (infinite ones; finite ones have ended once the phase is settled) and the computed
// transition-* / animation-* longhands of every element (base = the most frequent value set, deltas per path).
// The initial phase (the settled page after its load, `initial`) keeps only the events of elements that are
// still in the document: an element that a load renders and removes again (the similar-works loader while
// its request is answered) gets an animation frame or not depending on timing, an intermediate state (40 §5);
// the loaders are censused with their requests held instead. The phases after a user action keep every event.
// Replaced units (`units`, `antdAttrs`, OD-28(c)(b)): keys, wrappers and antd's hashed keyframes as in the
// head of this file; a wrapper's row is kept only where it differs from the base of the other elements.
export function motionPhase({
  origins,
  initial = false,
  units = [],
  antdAttrs = [],
}) {
  const h = window.__p106
  h.setOrigins(origins)
  h.setAnimationNames(antdAttrs)
  const rec = window.__p106motion || { events: [] }
  const events = [
    ...new Set(
      rec.events
        .splice(0)
        .filter((e) => !initial || (e.target && e.target.isConnected))
        .map(
          (e) =>
            [
              e.type,
              e.path,
              e.animation ? h.animationName(e.name) : e.name,
              e.pseudo,
            ].join(' ') + (e.origin ? ` origin=${h.norm(e.origin)}` : '')
        )
    ),
  ].sort()
  const running = document
    .getAnimations()
    .filter((a) => a.playState === 'running' || a.playState === 'paused')
    .map((a) => {
      const t = a.effect.getTiming()
      const key = h.keyOf(a.effect.target, units)
      // below a unit's boundary: the origin the animation runs from (OD-28(c)(b))
      const origin =
        key && key.includes('/<')
          ? [
              `origin=${h.norm(
                getComputedStyle(
                  a.effect.target,
                  a.effect.pseudoElement || null
                ).getPropertyValue('transform-origin')
              )}`,
            ]
          : []
      return [
        a.constructor.name,
        key + (a.effect.pseudoElement || ''),
        a.animationName
          ? h.animationName(a.animationName)
          : a.transitionProperty || '',
        `duration=${t.duration}`,
        `delay=${t.delay}`,
        `iterations=${t.iterations}`,
        `easing=${t.easing}`,
        `fill=${t.fill}`,
        `direction=${t.direction}`,
        a.playState,
        ...origin,
      ].join(' ')
    })
    .sort()
  const objects = []
  const paths = []
  const wrappers = []
  for (const [el, path, wrapper] of h.walk(null, { units, wrappers: true })) {
    const cs = getComputedStyle(el)
    const o = {}
    const names = []
    for (let i = 0; i < cs.length; i += 1)
      if (/^(transition|animation)-/.test(cs[i])) names.push(cs[i])
    names.sort()
    for (const n of names)
      o[n] =
        n === 'animation-name'
          ? h.animationName(h.norm(cs.getPropertyValue(n)))
          : h.norm(cs.getPropertyValue(n))
    if (wrapper) wrappers.push([path, o])
    else {
      objects.push(o)
      paths.push(path)
    }
  }
  const { base, deltas } = h.compress(objects)
  const styles = {}
  deltas.forEach((d, i) => {
    if (Object.keys(d).length) styles[paths[i]] = d
  })
  for (const [path, o] of wrappers) {
    const d = {}
    for (const n of new Set([...Object.keys(o), ...Object.keys(base)]))
      if ((n in o ? o[n] : null) !== (n in base ? base[n] : null))
        d[n] = n in o ? o[n] : null
    if (Object.keys(d).length) styles[path] = { ...(styles[path] || {}), ...d }
  }
  return { events, running, base, styles }
}

// a phase is settled for motion once no finite animation runs any more
export function finiteAnimationsDone() {
  return document
    .getAnimations()
    .every(
      (a) =>
        a.playState !== 'running' ||
        a.effect.getComputedTiming().endTime === Infinity
    )
}

// T-805 c4: media-rule census of the runtime style sheets (document.styleSheets and adoptedStyleSheets, so a
// CSS-in-JS sheet is included): per sheet its owner, href (stack origin and the content hash of a Next CSS
// chunk replaced), rule counts by type, and every @media rule (also nested) with its at-rule chain, condition,
// number of child rules and the child selectors; plus the distinct media conditions. antd's own <style>
// elements (`antdAttrs`: the T-602 / T-729 list, OD-28(c)(a)) are left out, as in the head comparisons.
export function mediaCensus({ origins, antdAttrs = [] }) {
  const h = window.__p106
  h.setOrigins(origins)
  const isAntd = (s) =>
    !!s.ownerNode &&
    s.ownerNode.tagName === 'STYLE' &&
    antdAttrs.some((a) => s.ownerNode.hasAttribute(a))
  const label = (r) => {
    const t = r.constructor.name
    if (r.selectorText !== undefined) return r.selectorText
    if (t === 'CSSKeyframesRule') return `@keyframes ${r.name}`
    if (t === 'CSSMediaRule') return `@media ${r.conditionText}`
    if (t === 'CSSSupportsRule') return `@supports ${r.conditionText}`
    if (t === 'CSSFontFaceRule') return '@font-face'
    if (t === 'CSSImportRule') return `@import ${r.href}`
    if (t === 'CSSLayerBlockRule') return `@layer ${r.name}`
    if (t === 'CSSLayerStatementRule') return `@layer ${r.nameList.join(', ')}`
    if (t === 'CSSContainerRule') return `@container ${r.conditionText}`
    if (t === 'CSSPageRule') return '@page'
    return `@${t}`
  }
  const sheets = []
  const conditions = new Set()
  const list = [
    ...[...document.styleSheets].map((s) => [s, 'document']),
    ...[...(document.adoptedStyleSheets || [])].map((s) => [s, 'adopted']),
  ].filter(([s]) => !isAntd(s))
  list.forEach(([s, kind], index) => {
    const owner = s.ownerNode
      ? `${s.ownerNode.tagName.toLowerCase()}${
          s.ownerNode.id ? `#${s.ownerNode.id}` : ''
        }`
      : kind
    const href = s.href
      ? h.norm(s.href).replace(/\/[0-9a-f]{16,}\.css$/, '/<hash>.css')
      : null
    let rules
    try {
      rules = s.cssRules
    } catch (e) {
      sheets.push({ index, kind, owner, href, error: String(e.name) })
      return
    }
    const types = {}
    const media = []
    // at = the rule's index path in the sheet (1.4 = child 4 of rule 1); within = the enclosing at-rules
    const visit = (rs, at, within) => {
      for (let i = 0; i < rs.length; i += 1) {
        const r = rs[i]
        const t = r.constructor.name
        types[t] = (types[t] || 0) + 1
        if (t === 'CSSMediaRule') {
          conditions.add(r.conditionText)
          media.push({
            at: [...at, i].join('.'),
            within: within.join(' > '),
            condition: r.conditionText,
            rules: r.cssRules.length,
            children: [...r.cssRules].map(label),
          })
        }
        if (r.cssRules) visit(r.cssRules, [...at, i], [...within, label(r)])
      }
    }
    visit(rules, [], [])
    sheets.push({
      index,
      kind,
      owner,
      href,
      disabled: s.disabled,
      media: s.media ? s.media.mediaText : '',
      topLevelRules: rules.length,
      types,
      mediaRules: media,
    })
  })
  return { sheets, conditions: [...conditions].sort() }
}

export const mediaMatches = (conditions) =>
  conditions.map((c) => [c, window.matchMedia(c).matches])

// T-805 c5: cascade-layer and CSS-in-JS census (phase 7 brings antd's layered cssinjs). antd's own <style>
// elements (`antdAttrs`, OD-28(c)(a)) are left out of the counts: outside them no layer, cssinjs sheet or antd
// class or property may appear. They are recorded on their own in `antd`: per sheet, the owning attribute and
// each top-level rule (type, layer or keyframes names, selector, the properties that are not custom properties),
// with the @keyframes names of every other sheet, so c5 can check that antd's rules stay in @layer antd.
// Replaced units (`units`, OD-28(c)(b)): ant- class tokens below a unit's root or portal element (and on a `self`
// root) are not counted
// (class tokens may change there), nor those of a `selfOnly` root itself; everywhere else they still are.
export function layerCensus({ antdAttrs = [], units = [] } = {}) {
  const isAntd = (n) =>
    !!n && n.tagName === 'STYLE' && antdAttrs.some((a) => n.hasAttribute(a))
  const counts = {
    CSSLayerBlockRule: 0,
    CSSLayerStatementRule: 0,
    CSSScopeRule: 0,
    CSSContainerRule: 0,
  }
  const names = new Set()
  const keyframes = new Set()
  const visit = (rs) => {
    for (let i = 0; i < rs.length; i += 1) {
      const r = rs[i]
      const t = r.constructor.name
      if (t in counts) counts[t] += 1
      if (t === 'CSSKeyframesRule') keyframes.add(r.name)
      if (t === 'CSSLayerBlockRule') names.add(r.name)
      if (t === 'CSSLayerStatementRule') r.nameList.forEach((n) => names.add(n))
      if (r.cssRules) visit(r.cssRules)
    }
  }
  const antd = []
  const describe = (r) => {
    const t = r.constructor.name
    const out = { type: t }
    if (t === 'CSSLayerBlockRule') out.names = [r.name]
    if (t === 'CSSLayerStatementRule') out.names = [...r.nameList]
    if (t === 'CSSKeyframesRule') out.name = r.name
    if (t === 'CSSStyleRule') {
      const props = [...r.style]
      out.selector = r.selectorText
      out.props = props.filter((p) => !p.startsWith('--'))
      out.customProps = props.length - out.props.length
      out.antCustomOnly = props.every((p) => p.startsWith('--ant-'))
    }
    return out
  }
  for (const s of [
    ...document.styleSheets,
    ...(document.adoptedStyleSheets || []),
  ]) {
    if (isAntd(s.ownerNode)) {
      antd.push({
        attr: antdAttrs.find((a) => s.ownerNode.hasAttribute(a)),
        rules: [...s.cssRules].map(describe),
      })
      continue
    }
    try {
      visit(s.cssRules)
    } catch {
      // cross-origin sheets are counted by the media census
    }
  }
  const CSSINJS = [
    'data-css-hash',
    'data-rc-order',
    'data-rc-priority',
    'data-token-hash',
    'data-cache-path',
  ]
  return {
    rules: counts,
    layerNames: [...names].sort(),
    adoptedStyleSheets: (document.adoptedStyleSheets || []).length,
    styleElements: [...document.querySelectorAll('style')].filter(
      (n) => !isAntd(n)
    ).length,
    cssinjsStyleElements: [
      ...document.querySelectorAll(
        CSSINJS.map((a) => `style[${a}]`).join(', ')
      ),
    ].filter((n) => !isAntd(n)).length,
    antClassElements: [...document.querySelectorAll('[class*="ant-"]')].filter(
      (el) => {
        for (let e = el; e; e = e.parentElement)
          for (const u of units)
            if (u.selfOnly) {
              if (e === el && e.matches(u.root)) return false
            } else if (
              (e.matches(u.root) && (u.self || e !== el)) ||
              (u.portals || []).some((sel) => e !== el && e.matches(sel))
            )
              return false
        return true
      }
    ).length,
    antCustomProperties: [...getComputedStyle(document.documentElement)].filter(
      (p) => p.startsWith('--ant')
    ).length,
    antd: { sheets: antd, otherKeyframes: [...keyframes].sort() },
  }
}

// T-805 c5: the design's global element rules on bare probes (R-087's elements: button and the button
// types, label, input, select, textarea, ul): a probe container is appended to <body>, each probe's full
// style is recorded as a delta against the container's <div> sibling, and the container is removed again
export function probeCensus({ exclude, origins }) {
  const h = window.__p106
  h.setOrigins(origins)
  const ex = new Set(exclude)
  const box = document.createElement('div')
  box.setAttribute('data-p106-probe', '')
  const make = (html) => {
    const t = document.createElement('template')
    t.innerHTML = html
    return t.content.firstElementChild
  }
  const probes = [
    ['div', '<div></div>'],
    ['button', '<button>x</button>'],
    ['button[type=button]', '<button type="button">x</button>'],
    ['button[type=submit]', '<button type="submit">x</button>'],
    ['button[type=reset]', '<button type="reset">x</button>'],
    ['input[type=button]', '<input type="button" value="x">'],
    ['input[type=submit]', '<input type="submit" value="x">'],
    ['input[type=reset]', '<input type="reset" value="x">'],
    ['label', '<label>x</label>'],
    ['input', '<input>'],
    ['input[type=checkbox]', '<input type="checkbox">'],
    ['select', '<select><option>x</option></select>'],
    ['textarea', '<textarea></textarea>'],
    ['ul', '<ul><li>x</li></ul>'],
    ['ul > li', null],
  ]
  const els = []
  for (const [name, html] of probes) {
    if (!html) {
      els.push([name, els.find(([n]) => n === 'ul')[1].firstElementChild])
      continue
    }
    const el = make(html)
    box.appendChild(el)
    els.push([name, el])
  }
  document.body.appendChild(box)
  const styles = els.map(([name, el]) => [name, h.styleOf(el, ex)])
  box.remove()
  const div = styles[0][1]
  const out = {}
  for (const [name, o] of styles.slice(1)) {
    const d = {}
    for (const n of Object.keys(o)) if (o[n] !== div[n]) d[n] = o[n]
    for (const n of Object.keys(div)) if (!(n in o)) d[n] = null
    out[name] = d
  }
  return { div, probes: out }
}

// T-805 c5 layer probes (80 §1 PR 1, R-074, R-087): antd sits in `@layer antd`, search and design CSS stay
// unlayered and win. Targets: bare probes of the design's element rules (button, label, input, select,
// textarea, ul) and the first app element of a few selectors in #__next. For every property whose computed
// value differs from a bare <div>'s (the sentinel), one rule sets the sentinel on all targets, first inside
// `@layer antd`, then unlayered, with a selector of specificity (2,1,2) that beats the app's CSS-module rules.
// Per target and property: `author` = the layered rule loses and the unlayered one wins (unlayered search or
// design CSS beats antd's layer), `layer` = the layered rule wins (the value came from the UA sheet or from
// inheritance, which any author layer overrides), `inert` = neither changes it (inline style, a more specific
// rule, a used value). Transitions and animations are switched off while reading (so a read never lands mid
// transition) and their properties are left out. With antd mounted (PR 4) the record must stay the same: a
// layered antd sheet that lost its layer, or search CSS put into a layer, moves properties between the sets.
export function layerProbes({ exclude, targets }) {
  const ex = new Set(exclude)
  const MARK = 'data-p106-layer-target'
  const SEL = `html body [${MARK}]:not(#p106-a):not(#p106-b)`
  const MOTION = /^(transition|animation)(-|$)/
  const box = document.createElement('div')
  box.setAttribute('data-p106-probe', '')
  const bare = [
    ['button', '<button>x</button>'],
    ['label', '<label>x</label>'],
    ['input', '<input>'],
    ['select', '<select><option>x</option></select>'],
    ['textarea', '<textarea></textarea>'],
    ['ul', '<ul><li>x</li></ul>'],
  ]
  const div = document.createElement('div')
  box.appendChild(div)
  const els = []
  for (const [name, html] of bare) {
    const t = document.createElement('template')
    t.innerHTML = html
    const el = t.content.firstElementChild
    box.appendChild(el)
    els.push([`probe ${name}`, el])
  }
  document.body.appendChild(box)
  const app = {}
  for (const sel of targets) {
    const el = document.querySelector(sel)
    app[sel] = Boolean(el)
    if (el) els.push([sel, el])
  }
  const still = document.createElement('style')
  still.textContent = `[${MARK}], [${MARK}]::before, [${MARK}]::after { transition: none !important; animation: none !important; }`
  document.head.appendChild(still)
  for (const [, el] of els) el.setAttribute(MARK, '')
  const read = (el) => {
    const cs = getComputedStyle(el)
    const o = {}
    for (let i = 0; i < cs.length; i += 1) {
      const n = cs[i]
      if (!ex.has(n) && !MOTION.test(n)) o[n] = cs.getPropertyValue(n)
    }
    return o
  }
  const sentinel = read(div)
  div.removeAttribute(MARK)
  const s0 = els.map(([, el]) => read(el))
  const props = s0.map((o) =>
    Object.keys(o)
      .filter((n) => n in sentinel && o[n] !== sentinel[n])
      .sort()
  )
  const all = [...new Set(props.flat())].sort()
  const decls = all.map((n) => `${n}: ${sentinel[n]};`).join(' ')
  const probe = document.createElement('style')
  document.head.appendChild(probe)
  probe.textContent = `@layer antd { ${SEL} { ${decls} } }`
  const s1 = els.map(([, el]) => read(el))
  probe.textContent = `${SEL} { ${decls} }`
  const s2 = els.map(([, el]) => read(el))
  probe.remove()
  still.remove()
  for (const [, el] of els) el.removeAttribute(MARK)
  box.remove()
  const out = {}
  els.forEach(([name], i) => {
    const r = { author: [], layer: [], inert: [] }
    for (const n of props[i]) {
      if (s1[i][n] !== s0[i][n]) r.layer.push(n)
      else if (s2[i][n] !== s0[i][n]) r.author.push(n)
      else r.inert.push(n)
    }
    out[name] = r
  })
  return { app, targets: out }
}

// T-805 c5 `!important` under layers (7.0 review, R-087): a layered `!important` beats an unlayered one, the
// reverse of normal declarations. A probe <div> carries the design's `.sr-only` helper (unlayered, every
// declaration `!important`, styles/global/design/helpers.css); one rule in `@layer antd` sets three of its
// properties, first as normal declarations (they lose to the helper), then `!important` (they win). So a
// replaced unit must not put a design `!important` helper on an antd element whose sheet sets the same
// property `!important` (80 §3 per-PR acceptance item 8).
export function importantProbe() {
  const MARK = 'data-p106-important-target'
  const PROPS = ['position', 'width', 'margin-top']
  const el = document.createElement('div')
  el.className = 'sr-only'
  el.setAttribute(MARK, '')
  el.textContent = 'x'
  document.body.appendChild(el)
  const read = () => {
    const cs = getComputedStyle(el)
    return Object.fromEntries(PROPS.map((n) => [n, cs.getPropertyValue(n)]))
  }
  const design = read()
  const probe = document.createElement('style')
  document.head.appendChild(probe)
  const decls = (imp) =>
    `position: static${imp}; width: 37px${imp}; margin-top: 0${imp};`
  probe.textContent = `@layer antd { [${MARK}] { ${decls('')} } }`
  const layeredNormal = read()
  probe.textContent = `@layer antd { [${MARK}] { ${decls(' !important')} } }`
  const layeredImportant = read()
  probe.remove()
  el.remove()
  return { design, layeredNormal, layeredImportant }
}

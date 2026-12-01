// P0-10 DOM readers. The SSR view of a page is the raw HTTP body parsed by the browser's HTML parser in an
// inert document (DOMParser: scripting disabled, no subresource loads, comments kept), which is the "DOM
// parser, JS off" view of 40 §1; the hydrated view is the live document of a JS-enabled page.
import { REPLACED_UNITS } from '../../fixtures/replaced-units.mjs'

// the __NEXT_DATA__ payload is a JSON text inside one script element; its bytes do not change the parsed
// tree around it, so the large ones (/data-providers/ is ~7 MB) are replaced before they cross into the page
export function withoutNextData(html) {
  return html.replace(
    /(<script id="__NEXT_DATA__" type="application\/json">)[\s\S]*?(<\/script>)/,
    '$1{}$2'
  )
}

// in-page (serialised by page.evaluate, so self-contained; no eval: the app's CSP has no 'unsafe-eval'):
// source = raw HTML to parse inertly, or null for the live document; element -> { tag, attrs, text?, childNodes? }
function headReader(source) {
  const doc =
    source == null
      ? document
      : new DOMParser().parseFromString(source, 'text/html')
  const attrsOf = (el) => {
    const o = {}
    for (const a of el.attributes) o[a.name] = a.value
    return o
  }
  const nodesOf = (el) =>
    [...el.childNodes].map((n) =>
      n.nodeType === 8
        ? { type: 'comment', data: n.data }
        : n.nodeType === 3
          ? { type: 'text', data: n.data }
          : { type: 'element', tag: n.localName }
    )
  const describe = (el) => {
    const tag = el.localName
    const out = { tag, attrs: attrsOf(el) }
    if (tag === 'title') {
      out.text = el.textContent
      out.childNodes = nodesOf(el)
    } else if (['script', 'style', 'noscript'].includes(tag))
      out.text = el.textContent
    return out
  }
  const lead = []
  // nodes the parser moved into <body> ahead of the app root (a head broken open by markup, S-4)
  for (const n of doc.body ? [...doc.body.childNodes] : []) {
    if (n.nodeType === 1 && n.id === '__next') break
    if (n.nodeType === 3 && !n.data.trim()) continue
    lead.push(
      n.nodeType === 1
        ? describe(n)
        : n.nodeType === 3
          ? { text: n.data }
          : { comment: n.data }
    )
  }
  return {
    htmlAttrs: attrsOf(doc.documentElement),
    head: [...doc.head.children].map(describe),
    bodyLead: lead,
  }
}

export const parseHead = (page, html) =>
  page.evaluate(headReader, withoutNextData(html))
export const liveHead = (page) => page.evaluate(headReader, null)

// in-page: class census of a document (T-605). Every element under <body> that has a class attribute, plus
// every button, a, input and form, keyed by its DOM path (tag[n of that tag among siblings], #id kept for
// reading), with its class attribute and type, form, disabled, href, target, rel; image URLs (img src,
// svg image/use href) ride along so a wrong asset prefix (R-021) or an import object (R-007) shows. Also
// every attribute value (and <style> text) that contains "[object Object]".
// Inside a replaced unit's root or portal (e2e/fixtures/replaced-units.mjs, OD-28(c)(b)) a row is keyed by the
// unit and its tag's ordinal within the unit (`<DU-nn>/button[2]`), without class tokens, and only the census
// tags and elements with behaviour attributes are kept: wrappers, nesting and classes may change there. The
// app's own class tokens passed into the unit (its CSS-module tokens `[name]_[local]__[hash]`) are still
// censused: one `<DU-nn>/(app classes)` row per unit boundary with the sorted list of those tokens on the
// boundary and every element below it, wherever the unit puts them (design, antd and `ant-` tokens left out).
// A `selfOnly` entry opens no unit: its element is censused as any other, its class without antd's tokens.
function censusReader({ source, units: all = [] }) {
  const units = all.filter((u) => !u.selfOnly)
  const tokenRoots = all.filter((u) => u.selfOnly).map((u) => u.root)
  const classOf = (el) => {
    const v = el.getAttribute('class')
    if (!tokenRoots.some((s) => el.matches(s))) return v
    return v
      .split(' ')
      .filter((t) => !/^(ant-|css-var-)/.test(t))
      .join(' ')
  }
  const doc =
    source == null
      ? document
      : new DOMParser().parseFromString(source, 'text/html')
  const BEHAVIOUR = ['type', 'form', 'disabled', 'href', 'target', 'rel']
  const APP_MODULE = /^[A-Za-z0-9-]+_[A-Za-z0-9_-]+?__[A-Za-z0-9_-]{5}$/
  const TAGS = new Set(['button', 'a', 'input', 'form'])
  const rows = []
  const objectObject = []
  const step = (el) => {
    let i = 1
    for (let s = el.previousElementSibling; s; s = s.previousElementSibling)
      if (s.localName === el.localName) i++
    return `${el.localName}[${i}]${el.id ? `#${el.id}` : ''}`
  }
  const unitOf = (el) => {
    for (const u of units)
      if (el.matches(u.root) || (u.portals || []).some((s) => el.matches(s)))
        return u.du
    return null
  }
  const unitCounts = {}
  const walk = (el, prefix, unit = null) => {
    const entered = unit ? null : unitOf(el)
    if (entered) {
      unit = entered
      unitCounts[unit] = unitCounts[unit] || {}
      const tokens = [el, ...el.querySelectorAll('[class]')]
        .flatMap((e) => (e.getAttribute('class') || '').split(/\s+/))
        .filter((t) => APP_MODULE.test(t))
        .map((t) => t.replace(/__[A-Za-z0-9_-]{5}$/, ''))
        .sort()
      rows.push({
        path: `<${unit}>/(app classes)`,
        class: tokens.join(' '),
        attrs: {},
      })
    }
    // ordinals count the elements of one tag within the unit; rows come only from the census tags, img and
    // svg image/use, so added div/span wrappers move no ordinal
    if (unit) {
      const tag = el.localName
      const attrs = {}
      if (TAGS.has(tag))
        for (const n of BEHAVIOUR)
          if (el.hasAttribute(n)) attrs[n] = el.getAttribute(n)
      if (tag === 'img') {
        if (el.hasAttribute('src')) attrs.src = el.getAttribute('src')
        if (el.hasAttribute('srcset')) attrs.srcset = el.getAttribute('srcset')
      }
      if (tag === 'image' || tag === 'use') {
        const h = el.getAttribute('href') || el.getAttribute('xlink:href')
        if (h !== null) attrs.href = h
      }
      const n = unitCounts[unit]
      n[tag] = (n[tag] || 0) + 1
      const p = `<${unit}>/${tag}[${n[tag]}]`
      for (const a of el.attributes)
        if (a.value.includes('[object Object]'))
          objectObject.push({ path: p, attr: a.name, value: a.value })
      if (tag === 'style' && el.textContent.includes('[object Object]'))
        objectObject.push({ path: p, attr: '#text', value: el.textContent })
      if (TAGS.has(tag) || Object.keys(attrs).length)
        rows.push({ path: p, class: null, attrs })
      for (const c of el.children) walk(c, prefix, unit)
      return
    }
    const p = `${prefix}/${step(el)}`
    for (const a of el.attributes)
      if (a.value.includes('[object Object]'))
        objectObject.push({ path: p, attr: a.name, value: a.value })
    if (el.localName === 'style' && el.textContent.includes('[object Object]'))
      objectObject.push({ path: p, attr: '#text', value: el.textContent })
    const tag = el.localName
    const attrs = {}
    if (TAGS.has(tag))
      for (const n of BEHAVIOUR)
        if (el.hasAttribute(n)) attrs[n] = el.getAttribute(n)
    if (tag === 'img') {
      if (el.hasAttribute('src')) attrs.src = el.getAttribute('src')
      if (el.hasAttribute('srcset')) attrs.srcset = el.getAttribute('srcset')
    }
    if (tag === 'image' || tag === 'use') {
      const h = el.getAttribute('href') || el.getAttribute('xlink:href')
      if (h !== null) attrs.href = h
    }
    if (el.hasAttribute('class') || Object.keys(attrs).length || TAGS.has(tag))
      rows.push({
        path: p,
        class: el.hasAttribute('class') ? classOf(el) : null,
        attrs,
      })
    for (const c of el.children) walk(c, p)
  }
  if (doc.body) walk(doc.body, '/html[1]')
  return { rows, objectObject }
}

export const parsedCensus = (page, html, units = REPLACED_UNITS) =>
  page.evaluate(censusReader, { source: withoutNextData(html), units })
export const liveCensus = (page, units = REPLACED_UNITS) =>
  page.evaluate(censusReader, { source: null, units })

// the __NEXT_DATA__ JSON of a raw HTML body (T-610)
export function nextDataOf(html) {
  const m =
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(
      html
    )
  return m ? JSON.parse(m[1]) : null
}

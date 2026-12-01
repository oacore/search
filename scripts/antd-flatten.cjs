// antd's CSS without @layer (7.0 record §10 items 4 and 7; scripts/antd-extract.mjs).
//
// cssinjs puts every antd sheet in `@layer antd`, so search CSS (unlayered) wins every tie. The 9
// `.browserslistrc` versions without cascade layers drop such a block whole. flatten() gives the same
// cascade without layers:
// - every `@layer` block is unwrapped and every `@layer` statement dropped;
// - every style rule is split into one rule per selector, and the rules are stably sorted by the
//   selector's own specificity: with equal (zero) specificity, source order then picks the same winner
//   among antd's rules as their specificity did;
// - each selector is wrapped in `:where()` up to its first pseudo-element, so antd's rules have zero
//   specificity (plus the pseudo-element) and lose to any search rule that matches the same element,
//   given that they come first in the cascade (styles/global/index.css imports them first);
// - everything sits in one `@supports (--antd-extract: 1)` block, which marks antd's CSS in the
//   shipped files (T-003 c5, T-802 CASCADE) and is true wherever `:where()` is supported.
// Browsers without `:where()` drop these rules (an unknown selector invalidates the rule), as they
// drop the `@layer` block today. The cache-path rule of cssinjs is returned as a map, not as CSS.
const postcss = require('postcss')

const MARKER = '@supports (--antd-extract: 1)'
const CACHE_PATH = '.data-ant-cssinjs-cache-path'
const LEGACY_PSEUDO_ELEMENTS = /^(before|after|first-line|first-letter)$/i
const ZERO_PSEUDO = /^where$/i
const MAX_PSEUDO = /^(is|not|has|matches|-webkit-any|-moz-any)$/i
const NTH_OF = /^nth-(last-)?child$/i

// top-level commas of a selector list, outside brackets, parentheses and strings
function splitList(text) {
  const out = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (ch === '\\') i += 1
    else if (quote) {
      if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(' || ch === '[') depth += 1
    else if (ch === ')' || ch === ']') depth -= 1
    else if (ch === ',' && depth === 0) {
      out.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  out.push(text.slice(start).trim())
  return out.filter(Boolean)
}

// index just after the `)` that closes the `(` at `open`
function closeParen(text, open) {
  let depth = 0
  let quote = null
  for (let i = open; i < text.length; i += 1) {
    const ch = text[i]
    if (ch === '\\') i += 1
    else if (quote) {
      if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(') depth += 1
    else if (ch === ')') {
      depth -= 1
      if (depth === 0) return i + 1
    }
  }
  throw new Error(`antd-flatten: unbalanced parentheses in ${text}`)
}

function closeBracket(text, open) {
  let quote = null
  for (let i = open + 1; i < text.length; i += 1) {
    const ch = text[i]
    if (ch === '\\') i += 1
    else if (quote) {
      if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === ']') return i + 1
  }
  throw new Error(`antd-flatten: unbalanced brackets in ${text}`)
}

const IDENT = /^(-?[_a-zA-Z -￿-]|\\.)([_a-zA-Z0-9 -￿-]|\\.)*/

const add = (x, y) => [x[0] + y[0], x[1] + y[1], x[2] + y[2]]
const cmp = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
const max = (list) =>
  list.map(specificity).reduce((m, s) => (cmp(s, m) > 0 ? s : m), [0, 0, 0])

// Selectors Level 4 specificity [ids, classes, types] of one complex selector; `pseudoElementAt`
// is the index of its first pseudo-element (-1 if none)
function scan(selector) {
  let s = [0, 0, 0]
  let pseudoElementAt = -1
  let i = 0
  const text = selector
  while (i < text.length) {
    const ch = text[i]
    if (/[\s>+~|]/.test(ch)) i += 1
    else if (ch === '*') i += 1
    else if (ch === '#' || ch === '.') {
      const m = IDENT.exec(text.slice(i + 1))
      if (!m) throw new Error(`antd-flatten: bad selector ${text}`)
      s = add(s, ch === '#' ? [1, 0, 0] : [0, 1, 0])
      i += 1 + m[0].length
    } else if (ch === '[') {
      s = add(s, [0, 1, 0])
      i = closeBracket(text, i)
    } else if (ch === ':') {
      const element = text[i + 1] === ':'
      const at = i
      i += element ? 2 : 1
      const m = IDENT.exec(text.slice(i))
      if (!m) throw new Error(`antd-flatten: bad selector ${text}`)
      const name = m[0]
      i += name.length
      let args = null
      if (text[i] === '(') {
        const end = closeParen(text, i)
        args = text.slice(i + 1, end - 1)
        i = end
      }
      if (element || LEGACY_PSEUDO_ELEMENTS.test(name)) {
        s = add(s, [0, 0, 1])
        if (pseudoElementAt < 0) pseudoElementAt = at
      } else if (ZERO_PSEUDO.test(name)) {
        // :where() adds nothing
      } else if (MAX_PSEUDO.test(name) && args !== null)
        s = add(s, max(splitList(args)))
      else if (NTH_OF.test(name) && args !== null && /\sof\s/i.test(args))
        s = add(
          add(s, [0, 1, 0]),
          max(splitList(args.slice(args.search(/\sof\s/i) + 4)))
        )
      else s = add(s, [0, 1, 0])
    } else {
      const m = IDENT.exec(text.slice(i))
      if (!m) throw new Error(`antd-flatten: bad selector ${text}`)
      s = add(s, [0, 0, 1])
      i += m[0].length
    }
  }
  return { specificity: s, pseudoElementAt }
}

function specificity(selector) {
  return scan(selector).specificity
}

// the selector with its part before the first pseudo-element in :where()
function zeroed(selector) {
  const { pseudoElementAt } = scan(selector)
  if (pseudoElementAt < 0) return `:where(${selector})`
  const head = selector.slice(0, pseudoElementAt).trim()
  return `:where(${head || '*'})${selector.slice(pseudoElementAt)}`
}

const CONDITIONAL = /^(media|supports|container|document)$/i

// { css, paths }: css is the flattened, marked CSS ('' for empty input); paths the cssinjs
// cache-path map (path -> style hash) of the input's cache-path rule
function flatten(input) {
  const root = postcss.parse(input)
  const paths = {}
  const atRules = []
  const items = []
  let rules = 0
  const visit = (container, chain) => {
    container.each((node) => {
      if (node.type === 'comment') return
      if (node.type === 'atrule' && /^layer$/i.test(node.name)) {
        if (node.nodes) visit(node, chain)
        return
      }
      if (node.type === 'atrule' && CONDITIONAL.test(node.name)) {
        visit(node, [...chain, `@${node.name} ${node.params}`])
        return
      }
      if (node.type === 'atrule') {
        // @keyframes, @font-face, @property: kept in source order, before every rule
        atRules.push({ chain, node: node.clone() })
        return
      }
      if (node.type !== 'rule')
        throw new Error(`antd-flatten: unexpected ${node.type}`)
      if (node.selector.trim() === CACHE_PATH) {
        node.walkDecls('content', (decl) => {
          const content = decl.value.replace(/^"/, '').replace(/"$/, '')
          content
            .split(';')
            .filter(Boolean)
            .forEach((item) => {
              const at = item.lastIndexOf(':')
              paths[item.slice(0, at)] = item.slice(at + 1)
            })
        })
        return
      }
      if (node.nodes.some((child) => child.type === 'rule'))
        throw new Error(`antd-flatten: nested rule in ${node.selector}`)
      const decls = node.nodes
        .filter((child) => child.type === 'decl')
        .map(
          (decl) =>
            `${decl.prop}:${decl.value.replace(/\s*\n\s*/g, ' ')}${
              decl.important ? ' !important' : ''
            }`
        )
      if (!decls.length) return
      rules += 1
      splitList(node.selector).forEach((selector) => {
        items.push({
          rule: rules,
          chain,
          selector,
          decls: decls.join(';'),
          specificity: specificity(selector),
          index: items.length,
        })
      })
    })
  }
  visit(root, [])
  if (!atRules.length && !items.length) return { css: '', paths }
  items.sort((x, y) => cmp(x.specificity, y.specificity) || x.index - y.index)
  const wrap = (chain, body) =>
    chain.reduceRight((inner, at) => `${at}{${inner}}`, body)
  const out = atRules.map(({ chain, node }) => wrap(chain, node.toString()))
  // selectors of one source rule that stay adjacent share one rule again: a browser that drops
  // the list for one unknown selector dropped the source rule too
  let last = null
  items.forEach((item) => {
    if (last && last.rule === item.rule)
      last.selectors.push(zeroed(item.selector))
    else {
      last = {
        rule: item.rule,
        chain: item.chain,
        decls: item.decls,
        selectors: [zeroed(item.selector)],
      }
      out.push(last)
    }
  })
  const css = out
    .map((entry) =>
      typeof entry === 'string'
        ? entry
        : wrap(entry.chain, `${entry.selectors.join(',')}{${entry.decls}}`)
    )
    .join('\n')
  return { css: `${MARKER}{\n${css}\n}\n`, paths }
}

module.exports = { flatten, specificity, zeroed, splitList, MARKER }

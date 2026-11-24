// T-417 (41 E; R-024, R-025, R-056, R-075; Q-047, Q-068, Q-072, Q-090): the
// design contract of the 23 @oacore/design components the app imports, plus
// `useCookie` and `classNames` (findings/04 §0), on the implementation the app
// uses: the 7.1 ports and the 7.2 antd units (lib/P0-07/impl.js; the package
// run, IMPL=design, was retired at 7.F, 80 §5 item 1).
// c1 DOM and classes of every unit state (lib/P0-07/units.jsx: the styleguide
//    props of findings/04 §5 and the app's call shapes), the statics, both
//    classNames shapes, useCookie, the 60 §6 preserved behaviours and the E22
//    count (Q-090 (b)).
// c2 interaction census: click, dblclick, hover 300 ms, focus, Enter, Space,
//    Esc, ArrowDown on every node of every state, each on a fresh render:
//    DOM mutations, focus, URL and navigation intents, network,
//    checkValidity() (lib/P0-07/census.js).
// c3 the package census is the reference for the copy (W0.5, W5), each port
//    (7.1) and each antd unit (7.2): it was recorded per component under
//    lib/P0-07/reference/ from the installed 5.0.74 package and is frozen since
//    7.F (nothing records it); a second census in a fresh module registry
//    reproduces it exactly. Every c1, c2 and c4 comparison below is the
//    implementation against the package reference.
// c4 overlays (modal, select, popover, header dropdown) open: window blur,
//    scroll by 100 px, resize by +1 and -1 px: DOM mutations, focus, network.
// Every unit census runs in its own fresh module registry
// (lib/P0-07/fresh.js), so it does not depend on the tests selected before it.
import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import util from 'util'

import React from 'react'
import { hydrateRoot } from 'react-dom/client'
import ReactDOMServer from 'react-dom/server'

import { setupMsw } from '../../utils/msw'
import { render, act, screen } from '../../utils/render'
import { restoreClock } from '../../utils/clock'

const census = require('./lib/P0-07/census')
const { fresh } = require('./lib/P0-07/fresh')
const reference = require('./lib/P0-07/reference')
const {
  UNITS,
  COMPONENT_NAMES,
  PROVIDER_A,
  PROVIDER_B,
  SEARCH_RESULT_DATA,
  FIELDSET_ITEMS,
  HeaderPage,
  headerConfig,
  SelectHarness,
  optionList,
} = require('./lib/P0-07/units')
const { loadImpl, implName } = require('./lib/P0-07/impl')

const { server } = setupMsw()

const IMPL = implName()
const impl = loadImpl(IMPL)
const I = impl.components

// a full unit census takes seconds to minutes on a loaded machine
jest.setTimeout(20 * 60 * 1000)

const ROOT = path.resolve(__dirname, '..', '..', '..')
// the frozen design CSS the app serves (6.9, DV7; the package left at 7.F)
const css = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

// the 23 components of findings/04 §0
const COMPONENTS = [
  'Button',
  'Card',
  'Cookies',
  'CookiesProvider',
  'DataProviderLogo',
  'DesignProvider',
  'ExpandableList',
  'Fieldset',
  'Footer',
  'Form',
  'Header',
  'Histoslider',
  'Icon',
  'Link',
  'LoadingBar',
  'MathMarkdown',
  'MetadataList',
  'Modal',
  'Popover',
  'ProgressSpinner',
  'SearchResult',
  'Select',
  'TextField',
]

// ---------- the unit censuses (one fresh module registry per unit) ----------
const censusCache = new Map()
const computeCensus = (name) =>
  fresh(async ({ census: engine, units, impl: freshImpl }) => {
    const unit = units.UNITS.find((u) => u.name === name)
    return engine.unitCensus(unit, freshImpl, { server })
  })

// the package reference is frozen (7.F): no run records it
const censusOf = (name) => {
  if (!censusCache.has(name)) censusCache.set(name, computeCensus(name))
  return censusCache.get(name)
}

const staticPart = (states) =>
  Object.fromEntries(
    Object.entries(states).map(([k, s]) => [
      k,
      { dom: s.dom, mount: s.mount, nodes: s.nodes },
    ])
  )

const interactionPart = (states) =>
  Object.fromEntries(
    Object.entries(states).map(([k, s]) => [k, s.interactions])
  )

// ---------- direct tests: mounting with the fake clock ----------
// requests in flight (census.settle waits until none is pending)
const net = { pending: 0 }
server.events.on('request:start', () => {
  net.pending += 1
})
const answered = () => {
  net.pending = Math.max(0, net.pending - 1)
}
server.events.on('response:mocked', answered)
server.events.on('request:unhandled', answered)

const settle = async () => {
  await census.settle(net)
}

const mount = async (element) => {
  let view
  await act(async () => {
    view = render(element)
  })
  await settle()
  return view
}

// console output a test expects (React errors of the hook-order quirks,
// development-only warnings); anything else still fails the test
const expectConsole = () => {
  const lines = []
  const spies = ['error', 'warn'].map((level) =>
    jest.spyOn(console, level).mockImplementation((...args) => {
      lines.push(`${level} ${util.format(...args).split('\n')[0]}`)
    })
  )
  return {
    lines,
    restore: () => spies.forEach((s) => s.mockRestore()),
  }
}

class Boundary extends React.Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    const { error } = this.state
    const { children } = this.props
    return error ? <p data-testid="boundary">{error.message}</p> : children
  }
}

const requests = []
server.events.on('request:start', ({ request }) => {
  requests.push({
    method: request.method,
    url: request.url,
    credentials: request.credentials,
    authorization: request.headers.get('authorization'),
  })
})

beforeAll(() => {
  census.installWindowGuards()
})

beforeEach(() => {
  census.resetEnvironment()
  census.fakeTimers()
  requests.length = 0
  net.pending = 0
})

afterEach(() => {
  census.resetEnvironment()
  restoreClock()
})

describe(`T-417 @P0 design contract (IMPL=${IMPL})`, () => {
  test('T-417 c1 @P0 the 23 components, useCookie and classNames resolve to one object through every import path the app uses', () => {
    expect(Object.keys(I).sort()).toEqual([...COMPONENTS].sort())
    expect(COMPONENT_NAMES.sort()).toEqual([...COMPONENTS].sort())
    for (const name of COMPONENTS) expect(I[name]).toBeTruthy()
    expect(typeof impl.useCookie).toBe('function')
    // 7.F (CS-DSN-7): the package left; the app imports every unit from
    // components/, and the same module answers each path in this registry
    expect(Object.keys(impl.appPaths).sort()).toEqual([...COMPONENTS].sort())
    for (const [name, [request, key]] of Object.entries(impl.appPaths))
      expect([name, require(request)[key] === I[name]]).toEqual([name, true])
    expect(require('components/common/cookies/use-cookies').useCookie).toBe(
      impl.useCookie
    )
    expect(require('components/common/class-names/namespace')).toBe(
      impl.classNamesNamespace
    )
    expect(require('components/common/class-names').default).toBe(
      impl.classNamesDefault
    )
    expect(impl.classNamesNamespace.default).toBe(impl.classNamesDefault)
  })

  describe.each(UNITS.map((u) => [u.name, u]))(
    'T-417 c1 @P0 %s states',
    (name, unit) => {
      test(`T-417 c1 @P0 ${name}: DOM, classes and mount effects of every state equal the package reference (${unit.du})`, async () => {
        const result = await censusOf(name)
        const ref = reference.read(name)
        expect(ref.impl).toBe('design')
        expect(Object.keys(result.states)).toEqual(Object.keys(unit.states))
        expect(staticPart(result.states)).toEqual(staticPart(ref.states))
      })
    }
  )

  test('T-417 c1 @P0 statics: Card, Modal, MetadataList, ExpandableList, Form, Header.useSearchBar, Select.Option (60 §6 row 14)', () => {
    for (const s of ['Title', 'Description', 'Footer'])
      expect(typeof I.Card[s]).toBe('function')
    for (const s of ['Title', 'Content', 'Footer'])
      expect(typeof I.Modal[s]).toBe('function')
    expect(I.MetadataList.Item).toBeTruthy()
    expect(I.ExpandableList.Item).toBeTruthy()
    for (const s of ['Control', 'Label', 'Group', 'Addon'])
      expect(I.Form[s]).toBeTruthy()
    expect(typeof I.Header.useSearchBar).toBe('function')
    expect(I.Select.Option).toBeTruthy()
    // names the components rely on (the Select keeps only SelectOption
    // children, findings/04 §4 row 13)
    expect(I.Select.Option.displayName).toBe('SelectOption')
    expect(I.Modal.Title.displayName).toBe('ModalTitle')
    expect(I.MetadataList.Item.displayName).toBe('MetaDataList.Item')
    expect(I.ExpandableList.displayName).toBe('ExpandableList')
    expect(I.ExpandableList.Item.displayName).toBe('ExpandableList.Item')
  })

  test('T-417 c1 @P0 classNames: the namespace (use, from, default) and the default class with statics give the same strings (60 §6 row 13)', async () => {
    const ns = impl.classNamesNamespace
    const Cls = impl.classNamesDefault
    expect(ns.default).toBe(Cls)
    expect(ns.use).toBe(Cls.use)
    expect(ns.from).toBe(Cls.from)
    expect(String(ns.use('a', { b: true, c: false }, ['d', null]))).toBe(
      'a b d'
    )
    expect(String(Cls.use('a', { b: true, c: false }, ['d', null]))).toBe(
      'a b d'
    )
    // .from maps names through a CSS module, unknown names stay as written
    expect(
      String(
        ns.use('button', 'text').from({ button: 'h-button' }).join('extra')
      )
    ).toBe('h-button text extra')
    expect(String(Cls.from({ x: 'h-x' }).use('x y'))).toBe('h-x y')
    // a ClassNames inside use() and join() is flattened
    expect(String(ns.use(Cls.use('inner'), 'outer'))).toBe('inner outer')
    expect(String(ns.use('x').join(Cls.use('y')))).toBe('x y')
    expect(String(ns.use())).toBe('')
    expect(String(ns.use(false, undefined).join(undefined))).toBe('')
    expect(ns.use('a') instanceof Cls).toBe(true)
    // React stringifies the object it gets as className
    const view = await mount(<div className={ns.use('k', { j: true })} />)
    expect(view.container.firstChild.getAttribute('class')).toBe('k j')
  })

  test('T-417 c1 @P0 classNames: chaining, snapshots, module merge, own keys and the app instances inside the components (60 §6 row 13)', async () => {
    const ns = impl.classNamesNamespace
    const Cls = impl.classNamesDefault
    // every call returns the same instance
    const chain = ns.use('a')
    expect(chain.use('b')).toBe(chain)
    expect(chain.from({})).toBe(chain)
    expect(chain.join('c')).toBe(chain)
    expect(String(chain)).toBe('a b c')
    expect(String(chain)).toBe('a b c')
    // the last join wins; falsy appendices are dropped
    expect(String(ns.use('a').join('b').join('c'))).toBe('a c')
    expect(String(ns.use('a').join(0))).toBe('a')
    expect(String(ns.use('a').join(''))).toBe('a')
    expect(String(ns.use('a').join(Cls.use()))).toBe('a')
    expect(String(ns.use().join('z'))).toBe('z')
    // a ClassNames inside use() and join() is read when it is passed
    const inner = Cls.use('i')
    const outer = ns.use(inner)
    const joined = ns.use('o').join(inner)
    inner.use('later')
    expect(String(outer)).toBe('i')
    expect(String(joined)).toBe('o i')
    // modules merge; only own names map, inherited names stay as written
    expect(
      String(ns.from({ a: 'A' }).from({ b: 'B' }).use('a b toString'))
    ).toBe('A B toString')
    expect(String(Cls.use({ x: true }).from({ x: 'X' }))).toBe('X')
    // own keys: appendix appears with the first join
    expect(Object.keys(ns.use('a'))).toEqual(['classList', 'module'])
    expect(Object.keys(ns.use('a').join('b'))).toEqual([
      'classList',
      'module',
      'appendix',
    ])
    expect(Object.keys(Cls).sort()).toEqual(['from', 'use'])
    // an instance as className of a component that joins it (Card, Button,
    // Modal: `.join(className)`): empty adds nothing, not even a space
    const classOf = async (element) => {
      const v = await mount(element)
      const value = v.container.firstChild.getAttribute('class')
      v.unmount()
      return value
    }
    const card = await classOf(<I.Card>x</I.Card>)
    expect(await classOf(<I.Card className={ns.use()}>x</I.Card>)).toBe(card)
    expect(
      await classOf(<I.Card className={ns.use(undefined)}>x</I.Card>)
    ).toBe(card)
    expect(await classOf(<I.Card className={ns.use('extra')}>x</I.Card>)).toBe(
      `${card} extra`
    )
    const button = await classOf(<I.Button>x</I.Button>)
    expect(await classOf(<I.Button className={Cls.use()}>x</I.Button>)).toBe(
      button
    )
    expect(
      await classOf(<I.Button className={ns.use('p', { q: true })}>x</I.Button>)
    ).toBe(`${button} p q`)
  })

  test('T-417 c1 @P0 Icon: sprite URLs from the generated config, attribute order, children, ref and statics (DU-02, 60 §6 row 16, R-022)', async () => {
    const markup = (element) => ReactDOMServer.renderToStaticMarkup(element)
    const svg = (attrs, href) =>
      `<svg ${attrs}>${
        href === undefined ? '<use></use>' : `<use href="${href}"></use>`
      }</svg>`
    const base = 'class="icon-icon-35iz-" role="img" width="24" height="24"'
    // a sprite reference gets iconsPublicPath of the generated config; any
    // other value is used as it is; no src gives no href
    expect(markup(<I.Icon src="#check" />)).toBe(
      svg(base, '/static/search/icons.svg#check')
    )
    expect(markup(<I.Icon src="/static/search/images/logo.svg" />)).toBe(
      svg(base, '/static/search/images/logo.svg')
    )
    expect(markup(<I.Icon src="check" />)).toBe(svg(base, 'check'))
    expect(markup(<I.Icon />)).toBe(svg(base))
    expect(markup(<I.Icon src={{ toString: () => '#menu' }} />)).toBe(
      svg(base, '/static/search/icons.svg#menu')
    )
    // the app's Icon (7.1.3) holds the values the package postinstall
    // generated from design.config.js (the package left at 7.F)
    expect(
      require(path.join(ROOT, 'components', 'common', 'icon', 'config.ts'))
        .default
    ).toEqual({
      publicPath: '/static/search',
      iconsPublicPath: '/static/search/icons.svg',
    })
    // alt is the aria-label; the rest props come after role, aria-label,
    // width and height, so they override them
    expect(markup(<I.Icon src="#a" alt="A" />)).toBe(
      svg(
        'class="icon-icon-35iz-" role="img" aria-label="A" width="24" height="24"',
        '/static/search/icons.svg#a'
      )
    )
    expect(
      markup(
        <I.Icon
          src="#a"
          alt="A"
          role="presentation"
          aria-label="B"
          width="16"
          height="16"
          fill="red"
          data-x="1"
          aria-hidden
        />
      )
    ).toBe(
      svg(
        'class="icon-icon-35iz-" role="presentation" aria-label="B" width="16" height="16" fill="red" data-x="1" aria-hidden="true"',
        '/static/search/icons.svg#a'
      )
    )
    // className is joined after the icon class, also as a classNames instance
    expect(markup(<I.Icon src="#a" className="x y" />)).toBe(
      svg(
        'class="icon-icon-35iz- x y" role="img" width="24" height="24"',
        '/static/search/icons.svg#a'
      )
    )
    expect(
      markup(<I.Icon src="#a" className={impl.classNamesNamespace.use('z')} />)
    ).toBe(
      svg(
        'class="icon-icon-35iz- z" role="img" width="24" height="24"',
        '/static/search/icons.svg#a'
      )
    )
    expect(
      markup(<I.Icon src="#a" className={impl.classNamesNamespace.use()} />)
    ).toBe(svg(base, '/static/search/icons.svg#a'))
    // children are replaced by the <use>
    expect(
      markup(
        <I.Icon src="#a">
          <title>t</title>
        </I.Icon>
      )
    ).toBe(svg(base, '/static/search/icons.svg#a'))
    // a ref reaches the <svg> (React 19 passes it as a prop)
    const ref = React.createRef()
    const view = await mount(<I.Icon src="#a" ref={ref} />)
    expect(ref.current).toBe(view.container.firstChild)
    expect(ref.current.tagName).toBe('svg')
    view.unmount()
    // a plain function component with these statics
    expect(typeof I.Icon).toBe('function')
    expect(I.Icon.name).toBe('Icon')
    expect(I.Icon.displayName).toBe('Icon')
    expect(Object.keys(I.Icon)).toEqual(['displayName', 'propTypes'])
    // the values: the name and the keys of the prop types
    expect(
      Object.values(I.Icon).map((v) =>
        typeof v === 'string' ? v : Object.keys(v)
      )
    ).toEqual(['Icon', ['src', 'alt']])
    expect(I.Icon.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 LoadingBar: class order, fixed, tag, className join, ignored props, ref and statics (DU-14)', async () => {
    const markup = (element) => ReactDOMServer.renderToStaticMarkup(element)
    const bar = 'loading-bar-loading-bar-2YaxI'
    const fixed = 'loading-bar-fixed-DHfYx'
    // an empty div with the frozen class; fixed adds its class after it
    expect(markup(<I.LoadingBar />)).toBe(`<div class="${bar}"></div>`)
    expect(markup(<I.LoadingBar fixed={false} />)).toBe(
      `<div class="${bar}"></div>`
    )
    expect(markup(<I.LoadingBar fixed />)).toBe(
      `<div class="${bar} ${fixed}"></div>`
    )
    expect(markup(<I.LoadingBar fixed="yes" />)).toBe(
      `<div class="${bar} ${fixed}"></div>`
    )
    // tag picks the element or component; it gets className only
    expect(markup(<I.LoadingBar fixed tag="span" className="extra" />)).toBe(
      `<span class="${bar} ${fixed} extra"></span>`
    )
    const seen = []
    const Probe = (props) => {
      const { className } = props
      seen.push(Object.keys(props))
      return <b className={className} />
    }
    expect(markup(<I.LoadingBar tag={Probe} />)).toBe(`<b class="${bar}"></b>`)
    expect(seen).toEqual([['className']])
    // className is joined after, also as a classNames instance
    expect(markup(<I.LoadingBar className="x y" />)).toBe(
      `<div class="${bar} x y"></div>`
    )
    expect(
      markup(<I.LoadingBar className={impl.classNamesNamespace.use('z')} />)
    ).toBe(`<div class="${bar} z"></div>`)
    expect(
      markup(<I.LoadingBar className={impl.classNamesNamespace.use()} />)
    ).toBe(`<div class="${bar}"></div>`)
    // every other prop is dropped, children too
    expect(
      markup(
        <I.LoadingBar
          id="i"
          aria-label="L"
          role="progressbar"
          style={{ color: 'red' }}
          data-x="1"
        >
          text
        </I.LoadingBar>
      )
    ).toBe(`<div class="${bar}"></div>`)
    // a ref does not reach the element
    const ref = React.createRef()
    const view = await mount(<I.LoadingBar ref={ref} />)
    expect(ref.current).toBeNull()
    expect(view.container.innerHTML).toBe(`<div class="${bar}"></div>`)
    view.unmount()
    // a plain function component with displayName only
    expect(typeof I.LoadingBar).toBe('function')
    expect(I.LoadingBar.name).toBe('LoadingBar')
    expect(I.LoadingBar.displayName).toBe('LoadingBar')
    expect(Object.keys(I.LoadingBar)).toEqual(['displayName'])
    expect(I.LoadingBar.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 MetadataList: dl and item markup, empty class, className join, prop spread, microdata, ref and statics (DU-12)', async () => {
    const markup = (element) => ReactDOMServer.renderToStaticMarkup(element)
    const list = 'metadata-list-list-3uNb8'
    const group = 'metadata-list-group-1lOSg'
    const empty = 'metadata-list-empty-1hpLJ'
    const { Item } = I.MetadataList
    // a dl with the frozen class; children as given
    expect(markup(<I.MetadataList>x</I.MetadataList>)).toBe(
      `<dl class="${list}">x</dl>`
    )
    expect(markup(<I.MetadataList />)).toBe(`<dl class="${list}"></dl>`)
    // className joined after (string or classNames instance), other props
    // spread on the dl
    expect(
      markup(
        <I.MetadataList className="a b" id="m" aria-busy="true" data-x="1">
          y
        </I.MetadataList>
      )
    ).toBe(`<dl class="${list} a b" id="m" aria-busy="true" data-x="1">y</dl>`)
    expect(
      markup(<I.MetadataList className={impl.classNamesNamespace.use('z')} />)
    ).toBe(`<dl class="${list} z"></dl>`)
    expect(
      markup(<I.MetadataList className={impl.classNamesNamespace.use()} />)
    ).toBe(`<dl class="${list}"></dl>`)
    // an item: div.group with a hidden dt (id-title) and a dd labelled by it
    expect(
      markup(
        <Item id="f" label="Field">
          CS
        </Item>
      )
    ).toBe(
      `<div class="${group}"><dt id="f-title">Field</dt><dd aria-labelledby="f-title">CS</dd></div>`
    )
    // children == null adds the empty class; other falsy children do not
    expect(markup(<Item id="e" label="E" />)).toBe(
      `<div class="${group} ${empty}"><dt id="e-title">E</dt><dd aria-labelledby="e-title"></dd></div>`
    )
    expect(
      markup(
        <Item id="e" label="E">
          {null}
        </Item>
      )
    ).toBe(
      `<div class="${group} ${empty}"><dt id="e-title">E</dt><dd aria-labelledby="e-title"></dd></div>`
    )
    for (const child of [0, '', false]) {
      expect(markup(<Item id="e">{child}</Item>)).toBe(
        `<div class="${group}"><dt id="e-title"></dt><dd aria-labelledby="e-title">${
          child === 0 ? '0' : ''
        }</dd></div>`
      )
    }
    // no id gives "undefined-title"
    expect(markup(<Item label="L">v</Item>)).toBe(
      `<div class="${group}"><dt id="undefined-title">L</dt><dd aria-labelledby="undefined-title">v</dd></div>`
    )
    // microdata goes to the dd, the rest of the props and className to the div
    expect(
      markup(
        <Item
          id="d"
          label="Date"
          className="c"
          itemProp="datePublished"
          itemScope="s"
          itemType="https://schema.org/Date"
          title="t"
          aria-busy="true"
        >
          2016
        </Item>
      )
    ).toBe(
      `<div class="${group} c" title="t" aria-busy="true"><dt id="d-title">Date</dt><dd aria-labelledby="d-title" itemProp="datePublished" itemScope="" itemType="https://schema.org/Date">2016</dd></div>`
    )
    expect(
      markup(
        <Item id="d" className={impl.classNamesNamespace.use('w')}>
          v
        </Item>
      )
    ).toBe(
      `<div class="${group} w"><dt id="d-title"></dt><dd aria-labelledby="d-title">v</dd></div>`
    )
    // a ref reaches the dl and the item's div (spread with the other props)
    const listRef = React.createRef()
    const itemRef = React.createRef()
    const view = await mount(
      <I.MetadataList ref={listRef}>
        <Item ref={itemRef} id="r" label="R">
          v
        </Item>
      </I.MetadataList>
    )
    expect(listRef.current).toBe(view.container.firstChild)
    expect(itemRef.current).toBe(view.container.firstChild.firstChild)
    expect(view.container.innerHTML).toBe(
      `<dl class="${list}"><div class="${group}"><dt id="r-title">R</dt><dd aria-labelledby="r-title">v</dd></div></dl>`
    )
    view.unmount()
    // plain function components; the statics in the package's order
    expect(typeof I.MetadataList).toBe('function')
    expect(I.MetadataList.name).toBe('MetadataList')
    expect(I.MetadataList.displayName).toBe('MetadataList')
    expect(Object.keys(I.MetadataList)).toEqual([
      'displayName',
      'Item',
      'propTypes',
    ])
    expect(Object.keys(Reflect.get(I.MetadataList, 'propTypes'))).toEqual([
      'children',
      'className',
    ])
    expect(I.MetadataList.defaultProps).toBeUndefined()
    expect(typeof Item).toBe('function')
    expect(Item.name).toBe('MetaDataListItem')
    expect(Item.displayName).toBe('MetaDataList.Item')
    expect(Object.keys(Item)).toEqual(['displayName', 'propTypes'])
    expect(Object.keys(Reflect.get(Item, 'propTypes'))).toEqual([
      'id',
      'label',
      'itemProp',
      'itemScope',
      'itemType',
    ])
    expect(Item.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 ExpandableList: list markup, className join, prop spread, show-more item and button, hidden items, expansion, focus, ref and statics (DU-22)', async () => {
    const markup = (element) => ReactDOMServer.renderToStaticMarkup(element)
    const list = 'expandable-list-list-2znM0'
    const showMore = 'expandable-list-show-more-2ndlc'
    const hide = 'expandable-list-hide-2DCLG'
    const { Item } = I.ExpandableList
    const items = (n, props = {}) =>
      Array.from({ length: n }, (_, i) => (
        <Item key={i} {...props}>{`i${i}`}</Item>
      ))
    // up to 4 children: an ol with the frozen class, children as given
    expect(markup(<I.ExpandableList />)).toBe(`<ol class="${list}"></ol>`)
    expect(markup(<I.ExpandableList>{items(4)}</I.ExpandableList>)).toBe(
      `<ol class="${list}"><li>i0</li><li>i1</li><li>i2</li><li>i3</li></ol>`
    )
    // className joined after (string or classNames instance), other props
    // spread on the ol, item props spread on the li
    expect(
      markup(
        <I.ExpandableList className="a b" id="x" aria-label="L" data-x="1">
          <Item className="c" title="t">
            v
          </Item>
        </I.ExpandableList>
      )
    ).toBe(
      `<ol class="${list} a b" id="x" aria-label="L" data-x="1"><li class="c" title="t">v</li></ol>`
    )
    expect(
      markup(<I.ExpandableList className={impl.classNamesNamespace.use('z')} />)
    ).toBe(`<ol class="${list} z"></ol>`)
    expect(
      markup(<I.ExpandableList className={impl.classNamesNamespace.use()} />)
    ).toBe(`<ol class="${list}"></ol>`)
    // 5 children: 2 shown with aria-setsize, the show-more item with the
    // package Button, the rest hidden (their own className after the hide
    // class)
    // (DU-03 is antd since 7.2.DU-03: its class tokens are OD-28(c)(b))
    const five = census.markupWithoutAntdTokens(
      markup(
        <I.ExpandableList>{items(5, { className: 'k' })}</I.ExpandableList>
      )
    )
    expect(five).toBe(
      `<ol class="${list}"><li class="k" aria-setsize="5">i0</li><li class="k" aria-setsize="5">i1</li><li aria-setsize="5" class="${showMore}"><button class="button-button-3fr3r button-text-2Jjil" title="Show more">+3\u00a0more</button></li><li class="${hide} k" aria-setsize="5">i2</li><li class="${hide} k" aria-setsize="5">i3</li><li class="${hide} k" aria-setsize="5">i4</li></ol>`
    )
    // non-element children above 4 throw in cloneElement
    const logs = expectConsole()
    try {
      expect(() =>
        markup(<I.ExpandableList>{['a', 'b', 'c', 'd', 'e']}</I.ExpandableList>)
      ).toThrow()
    } finally {
      logs.restore()
    }
    // a click expands; text-only items cannot take the focus and the error is
    // swallowed; the show-more item gets the hide class; the hidden items keep
    // only their own className (class="" when none)
    const ref = React.createRef()
    const view = await mount(
      <I.ExpandableList ref={ref}>{items(6)}</I.ExpandableList>
    )
    expect(ref.current).toBe(view.container.firstChild)
    const more = screen.getByTitle('Show more')
    expect(more.textContent).toBe('+4 more')
    await act(async () => {
      more.click()
    })
    await settle()
    expect(census.withoutUnitWrappers(view.container).innerHTML).toBe(
      `<ol class="${list}"><li aria-setsize="6">i0</li><li aria-setsize="6">i1</li><li aria-setsize="6" class="${showMore} ${hide}"><button class="button-button-3fr3r button-text-2Jjil" title="Show more">+4&nbsp;more</button></li><li aria-setsize="6" class="">i2</li><li aria-setsize="6" class="">i3</li><li aria-setsize="6" class="">i4</li><li aria-setsize="6" class="">i5</li></ol>`
    )
    expect(document.activeElement).toBe(document.body)
    // a second click changes nothing
    const before = view.container.innerHTML
    await act(async () => {
      more.click()
    })
    expect(view.container.innerHTML).toBe(before)
    view.unmount()
    // an item ref reaches the li (spread with the other props)
    const itemRef = React.createRef()
    const one = await mount(
      <I.ExpandableList>
        <Item ref={itemRef}>v</Item>
      </I.ExpandableList>
    )
    expect(itemRef.current).toBe(one.container.firstChild.firstChild)
    one.unmount()
    // plain function components; the statics in the package's order
    expect(typeof I.ExpandableList).toBe('function')
    expect(I.ExpandableList.name).toBe('ExpandableList')
    expect(Object.keys(I.ExpandableList)).toEqual(['displayName', 'Item'])
    expect(Reflect.get(I.ExpandableList, 'propTypes')).toBeUndefined()
    expect(I.ExpandableList.defaultProps).toBeUndefined()
    expect(typeof Item).toBe('function')
    expect(Item.name).toBe('ExpandableListItem')
    expect(Object.keys(Item)).toEqual(['displayName'])
    expect(Reflect.get(Item, 'propTypes')).toBeUndefined()
    expect(Item.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 MathMarkdown (DU-20): delimiters, KaTeX options, rejected math, breakLine, output fallback, statics', async () => {
    const markup = (element) => ReactDOMServer.renderToStaticMarkup(element)
    const box = (element) => {
      const div = document.createElement('div')
      div.innerHTML = markup(element)
      return div.firstChild
    }
    const MM = I.MathMarkdown
    // no string child: an empty span; other props never reach the span
    expect(markup(<MM />)).toBe('<span></span>')
    expect(markup(<MM>{5}</MM>)).toBe('<span></span>')
    expect(markup(<MM>{['a', 'b']}</MM>)).toBe('<span></span>')
    expect(markup(React.createElement(MM, null, ''))).toBe('<span></span>')
    expect(
      markup(
        <MM className="c" id="i">
          plain
        </MM>
      )
    ).toBe('<span>plain</span>')
    // $..$ and \(..\) inline, $$..$$ and \[..\] block; each formula in its own
    // span after the text before it
    const inline = box(<MM>{'a $x$ b \\(y\\) c'}</MM>)
    expect(inline.childNodes).toHaveLength(5)
    expect(inline.childNodes[0].textContent).toBe('a ')
    expect(inline.childNodes[2].textContent).toBe(' b ')
    expect(inline.childNodes[4].textContent).toBe(' c')
    expect(inline.querySelectorAll(':scope > span > .katex')).toHaveLength(2)
    expect(inline.querySelector('.katex-display')).toBeNull()
    const block = box(<MM>{'$$x$$ and \\[y\\]'}</MM>)
    expect(
      block.querySelectorAll(':scope > span > .katex-display')
    ).toHaveLength(2)
    // a displayMode prop reaches every formula (the options are the
    // formula's prototype)
    expect(
      box(<MM displayMode>$x$</MM>).querySelectorAll('.katex-display')
    ).toHaveLength(1)
    // output: html drops the MathML, mathml falls back to htmlAndMathml when
    // the probe finds no MathML layout (jsdom), unless enforceOutput
    const html = box(<MM output="html">$x$</MM>)
    expect(html.querySelector('.katex-mathml')).toBeNull()
    expect(html.querySelector('.katex-html')).not.toBeNull()
    const before = document.body.innerHTML
    const mathml = await mount(<MM output="mathml">$x$</MM>)
    expect(document.body.innerHTML).toBe(
      `${before}<div>${mathml.container.innerHTML}</div>`
    )
    expect(mathml.container.querySelector('.katex-mathml')).not.toBeNull()
    expect(mathml.container.querySelector('.katex-html')).not.toBeNull()
    mathml.unmount()
    const enforced = box(
      <MM output="mathml" enforceOutput>
        $x$
      </MM>
    )
    expect(enforced.querySelector('math')).not.toBeNull()
    expect(enforced.querySelector('.katex-html')).toBeNull()
    // rejected math: console.error and the raw string as HTML (throwOnError
    // defaults to true); throwOnError false renders KaTeX's error span instead
    const logs = expectConsole()
    let rejected
    try {
      rejected = box(<MM>{'a $\\foo <i>x</i>$ b'}</MM>)
    } finally {
      logs.restore()
    }
    expect(logs.lines).toEqual(['error couldn`t convert string \\foo <i>x</i>'])
    expect(rejected.innerHTML).toBe('a <span>\\foo <i>x</i></span> b')
    const quiet = expectConsole()
    let soft
    try {
      soft = box(<MM throwOnError={false}>{'$\\foo$'}</MM>)
    } finally {
      quiet.restore()
    }
    expect(quiet.lines).toEqual([])
    expect(soft.querySelector('.katex')).not.toBeNull()
    expect(soft.innerHTML).toContain('color:#cc0000')
    expect(soft.textContent).toContain('\\foo')
    // strict defaults to 'warn'
    const warn = expectConsole()
    try {
      box(<MM>$é$</MM>)
    } finally {
      warn.restore()
    }
    expect(warn.lines).toHaveLength(1)
    expect(warn.lines[0]).toMatch(
      /^warn LaTeX-incompatible input and strict mode is set to 'warn'/
    )
    // breakLine: each blank line of a text part becomes a <br>
    const lines = box(<MM breakLine>{'a\n\nb $x$ c\n\nd\ne'}</MM>)
    expect(lines.childNodes[0].textContent).toBe('a')
    expect(lines.childNodes[1].nodeName).toBe('BR')
    expect(lines.childNodes[2].textContent).toBe('b ')
    expect(lines.childNodes[3].nodeName).toBe('SPAN')
    expect(lines.childNodes[4].textContent).toBe(' c')
    expect(lines.childNodes[5].nodeName).toBe('BR')
    expect(lines.childNodes[6].textContent).toBe('d\ne')
    expect(lines.childNodes).toHaveLength(7)
    expect(markup(<MM>{'a\n\nb'}</MM>)).toBe('<span>a\n\nb</span>')
    // a ref is a prop under React 19: it goes to the KaTeX options, not the
    // span
    const ref = React.createRef()
    const view = await mount(<MM ref={ref}>$x$</MM>)
    expect(ref.current).toBeNull()
    view.unmount()
    // a plain function component; the statics in the package's order
    expect(typeof MM).toBe('function')
    expect(MM.name).toBe('MathMarkdown')
    expect(Object.keys(MM)).toEqual(['displayName', 'propTypes'])
    expect(MM.displayName).toBe('MathMarkdown')
    expect(Object.keys(Reflect.get(MM, 'propTypes'))).toEqual([
      'children',
      'displayMode',
      'leqno',
      'fleqn',
      'throwOnError',
      'errorColor',
      'minRuleThickness',
      'colorIsTextColor',
      'maxSize',
      'maxExpand',
      'strict',
      'trust',
      'output',
      'enforceOutput',
      'breakLine',
    ])
    expect(MM.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 Histoslider (DU-19): markup, className join, defaults, bar colours, data sorted in place, clicks, reset, drag, hover info, labels, listener, ref and statics', async () => {
    const markup = (element) => ReactDOMServer.renderToStaticMarkup(element)
    const H = I.Histoslider
    const root = 'histoslider-histoslider-e1hL_'
    const bars = 'histoslider-histograms-jkdFi'
    const item = 'histoslider-histogram-item-2QAoA'
    const range = 'histoslider-range-gykSf'
    const dots = 'histoslider-range-dots-1a0Ci'
    // three yearly buckets on a 300 px inner width: 100 px each
    const buckets = () => [
      { x0: 2010, x: 2011, y: 3 },
      { x0: 2011, x: 2012, y: 5 },
      { x0: 2012, x: 2013, y: 2 },
    ]
    const bar = (x0, h, fill) =>
      `<g transform="translate(${(x0 - 2010) * 100 + 1} 0)"><rect fill="#E0E0E0" width="98" height="${h}" rx="2" ry="2" x="0"></rect><rect fill="${fill}" style="cursor:pointer" width="98" height="${h}" x="0" class="${item}"></rect></g>`
    const handle = (x) =>
      `<g tabindex="0" transform="translate(${x}, 0)" style="outline:none"><circle style="fill:#b75400;stroke:#b75400" r="9" cx="0" cy="12.5" stroke-width="1"></circle><circle style="fill:#b75400;stroke:#b75400" r="9" cx="0" cy="12" stroke-width="1" class="${dots}"></circle></g>`
    // the full markup with the defaults and no selection: the extent is the
    // selection, every bucket is covered
    expect(
      markup(
        <H
          data={buckets()}
          width={340}
          selectFunc={() => {}}
          id="x"
          ref={null}
        />
      )
    ).toBe(
      `<div style="width:340px;padding:20px" class="${root}"><svg width="300" height="140" class="${bars}"><g transform="translate(0, 140)"><g transform="scale(1,-1)">${bar(2010, 84, '#EF8237')}${bar(2011, 140, '#EF8237')}${bar(2012, 56, '#EF8237')}</g></g></svg><div class="${range}"><svg style="overflow:visible;margin-bottom:0" height="20" width="300"><rect height="4" fill="#E0E0E0" x="0" y="10" width="300"></rect><rect height="4" fill="#b75400" x="0" y="10" width="300"></rect>${handle(0)}${handle(300)}</svg></div></div>`
    )
    // className joined after (string, classNames instance, empty instance)
    const cls = (className) =>
      markup(
        <H data={buckets()} selectFunc={() => {}} className={className} />
      ).match(/^<div [^>]*class="([^"]*)"/)[1]
    expect(cls('a b')).toBe(`${root} a b`)
    expect(cls(impl.classNamesNamespace.use('z'))).toBe(`${root} z`)
    expect(cls(impl.classNamesNamespace.use())).toBe(root)
    // a bucket is coloured only when the selection covers it whole; the range
    // bar starts at the lower end; the labels show selection[0] and
    // selection[1] - 1
    const partial = markup(
      <H
        data={buckets()}
        width={340}
        selection={[2013, 2010.5]}
        selectedBarColor="#111"
        unselectedColor="#222"
        rangeColor="#333"
        barPadding={0}
        barBorderRadius={4}
        sliderHeight={30}
        showLabels
        selectFunc={() => {}}
      />
    )
    expect(partial).toContain(
      '<svg width="300" height="130" class="histoslider-histograms-jkdFi">'
    )
    expect(partial.match(/<rect fill="#[0-9]+" style/g)).toEqual([
      '<rect fill="#222" style',
      '<rect fill="#111" style',
      '<rect fill="#111" style',
    ])
    expect(partial).toContain('rx="4" ry="4"')
    expect(partial).toContain(
      `<div class="${range}"><div class="histoslider-label-left-2oGjf">2013</div><div class="histoslider-label-right-1uA2E">2009.5</div><svg style="overflow:visible;margin-bottom:4rem" height="30" width="300"><rect height="4" fill="#222" x="0" y="10" width="300"></rect><rect height="4" fill="#333" x="50" y="10" width="250"></rect>`
    )
    expect(partial).toContain('<g tabindex="0" transform="translate(300, 0)"')
    expect(partial).toContain('<g tabindex="0" transform="translate(50, 0)"')
    // the scale clamps: a selection outside the data draws at the ends
    expect(
      markup(
        <H
          data={buckets()}
          width={340}
          selection={[1990, 2050]}
          selectFunc={() => {}}
        />
      )
    ).toContain(`${handle(0)}${handle(300)}`)
    // the caller's data array is sorted in place
    const unsorted = [buckets()[2], buckets()[0], buckets()[1]]
    markup(<H data={unsorted} selectFunc={() => {}} />)
    expect(unsorted.map((d) => d.x0)).toEqual([2010, 2011, 2012])
    // interactions: a bucket click selects it, a double click resets to
    // [first x0, last x0 + 1], on the bars and on the slider
    const calls = []
    const added = jest.spyOn(window, 'addEventListener')
    const removed = jest.spyOn(window, 'removeEventListener')
    const ref = React.createRef()
    const view = await mount(
      <H
        data={buckets()}
        width={340}
        selection={[2011, 2013]}
        showLabels
        ref={ref}
        selectFunc={(s) => calls.push(s)}
      />
    )
    expect(ref.current).toBeNull()
    const ups = added.mock.calls.filter((c) => c[0] === 'mouseup')
    expect(ups).toHaveLength(1)
    expect(ups[0][2]).toBe(false)
    const [histogram, slider] = view.container.querySelectorAll('svg')
    const items = histogram.querySelectorAll(`.${item}`)
    const fire = async (target, type, offsetX, init = {}) => {
      const event = new MouseEvent(type, { bubbles: true, ...init })
      if (offsetX !== undefined)
        Object.defineProperty(event, 'offsetX', { value: offsetX })
      await act(async () => {
        target.dispatchEvent(event)
      })
    }
    await fire(items[0], 'click')
    await fire(items[2], 'click')
    await fire(items[1], 'dblclick')
    await fire(slider, 'dblclick')
    expect(calls.splice(0)).toEqual([
      [2010, 2011],
      [2012, 2013],
      [2010, 2013],
      [2010, 2013],
    ])
    // hover: the info box with the year and the count; leaving removes it
    await fire(items[1], 'mouseover')
    const info = view.container.querySelector('.histoslider-info-3X3gT')
    expect(info.outerHTML).toBe(
      '<div style="display: block;" class="histoslider-info-3X3gT"><span>2011</span><div class="histoslider-info-box-TwKDC">Articles - <span> 5</span></div></div>'
    )
    await fire(items[1], 'mouseout', undefined, {
      relatedTarget: document.body,
    })
    expect(view.container.querySelector('.histoslider-info-3X3gT')).toBeNull()
    // a press on the slider moves the nearer end (unrounded), then a move
    // drags the other index (rounded); window mouseup ends the drag
    await fire(slider, 'mousedown', 50)
    await fire(slider, 'mousemove', 160)
    await fire(window, 'mouseup')
    await fire(slider, 'mousemove', 230)
    expect(calls.splice(0)).toEqual([
      [2010.5, 2013],
      [2011, 2012],
    ])
    await fire(slider, 'mousedown', 280)
    await fire(slider, 'mousemove', 30)
    await fire(window, 'mouseup')
    expect(calls.splice(0)).toEqual([
      [2011, 2012.8],
      [2010, 2013],
    ])
    // a press on a handle's top circle drags that handle only; the lower
    // circle passes the press on to the slider
    const handles = slider.querySelectorAll('g')
    await fire(handles[1].querySelectorAll('circle')[1], 'mousedown', 0)
    await fire(slider, 'mousemove', 130)
    await fire(window, 'mouseup')
    await fire(handles[0].querySelectorAll('circle')[0], 'mousedown', 20)
    await fire(window, 'mouseup')
    expect(calls.splice(0)).toEqual([
      [2011, 2011],
      [2010.2, 2013],
    ])
    // the listener goes on unmount (the first render's function)
    view.unmount()
    const downs = removed.mock.calls.filter((c) => c[0] === 'mouseup')
    expect(downs).toHaveLength(1)
    expect(downs[0][1]).toBe(ups[0][1])
    added.mockRestore()
    removed.mockRestore()
    // without showLabels no labels and no info box on hover
    const quiet = await mount(<H data={buckets()} selectFunc={() => {}} />)
    await fire(quiet.container.querySelector(`.${item}`), 'mouseover')
    expect(quiet.container.querySelector('.histoslider-info-3X3gT')).toBeNull()
    expect(
      quiet.container.querySelector('.histoslider-label-left-2oGjf')
    ).toBeNull()
    quiet.unmount()
    // a plain function; the statics in the package's order
    expect(typeof H).toBe('function')
    expect(H.name).toBe('Histoslider')
    expect(Object.keys(H)).toEqual(['displayName', 'propTypes'])
    expect(H.displayName).toBe('Histoslider')
    expect(Object.keys(Reflect.get(H, 'propTypes'))).toEqual([
      'data',
      'selectFunc',
      'selectedBarColor',
      'unselectedColor',
      'rangeColor',
      'width',
      'height',
      'selection',
      'barBorderRadius',
      'barPadding',
      'padding',
      'showOnDrag',
      'sliderHeight',
      'handleLabelFormat',
      'formatLabelFunction',
      'disableHistogram',
      'showLabels',
    ])
    expect(H.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 SearchResult (DU-16): card markup, variants, className join, prop spread, links, recommended header, footnote, logos, failed logo fetch, ref and statics', async () => {
    // (DU-05 is antd since 7.2.DU-05: the Links' antd class tokens are
    // OD-28(c)(b))
    const markup = (element) =>
      census.markupWithoutAntdTokens(
        ReactDOMServer.renderToStaticMarkup(element)
      )
    const R = I.SearchResult
    const card = 'card-container-11P0y card-elevated-1Clhn'
    const container = 'styles-container-2Sli1'
    const group = 'metadata-list-group-1lOSg'
    const empty = 'metadata-list-empty-1hpLJ'
    const item = (id, scope, label, value, extra = '') =>
      `<div class="${group}${value ? '' : ` ${empty}`}"><dt id="${id}-${scope}-title">${label}</dt><dd aria-labelledby="${id}-${scope}-title"${extra}>${value}</dd></div>`
    const caption = (text) =>
      `<span class="styles-thumbnail-caption-2Qdvz">${text}</span>`
    // no data: the defaults, a missing full text, empty items and caption
    expect(markup(<R id="a" />)).toBe(
      `<div class="${card} ${container} styles-full-text-missing-itR-a" id="work-a" itemScope="" itemType="https://schema.org/ScholarlyArticle"><header class="styles-header-13tcI"><h3 class="styles-title-1k6Ib" itemProp="name"></h3><div class="group-group-2Ka5T"></div></header><dl class="metadata-list-list-3uNb8 styles-metadata-list-34iT8"><div class="${group}"><dt id="a-author-title">Author</dt><dd aria-labelledby="a-author-title"><ol class="expandable-list-list-2znM0" aria-label="Author"></ol></dd></div>${item(
        'a',
        'venue',
        'Publication venue',
        ''
      )}${item(
        'a',
        'publication-date',
        'Publication date',
        '',
        ' itemProp="datePublished"'
      )}${item(
        'a',
        'field',
        'Field of study',
        '',
        ' itemProp="about"'
      )}</dl><figure class="styles-thumbnail-1xurx"><a><img itemProp="image" alt="" loading="lazy"/>${caption(
        ''
      )}</a></figure><div class="styles-content-35LN7" itemProp="abstract"><span></span></div><div class="styles-footnote-2WLsl"></div></div>`
    )
    // the other props spread after the card's own (itemType is overridden);
    // className joined after the variant and recommended classes; the
    // recommended header; redirect links with searchId; only the first comma
    // of a name is replaced; a date is stringified; a provider without a name
    // has no footnote entry; the linked title goes through MathMarkdown
    expect(
      markup(
        <R
          id="b"
          className="x y"
          title="t"
          itemType="over"
          data-x="1"
          searchId="s"
          renderRedirectLink
          useLogo={false}
          data={{
            workId: 7,
            title: 'T',
            author: [{ name: 'Doe, Jane, X' }],
            fullTextLink: 'https://x.org/a',
            metadataLink: '/m',
            isRecommended: true,
            publicationDate: 2020,
            dataProviders: [{ id: 1, name: 'P1' }, { id: 2 }],
          }}
        >
          abs
        </R>
      )
    ).toBe(
      `<div class="${card} ${container} styles-full-text-linked-1RAey styles-container-recommended-2a9gS x y" id="work-b" itemScope="" itemType="over" title="t" data-x="1"><div class="styles-text-upper-header-3Z0Zx">Recommended from our members</div><header class="styles-header-13tcI"><h3 class="styles-title-1k6Ib" itemProp="name"><a href="/m"><span>T</span></a></h3></header><dl class="metadata-list-list-3uNb8 styles-metadata-list-34iT8"><div class="${group}"><dt id="b-author-title">Author</dt><dd aria-labelledby="b-author-title"><ol class="expandable-list-list-2znM0" aria-label="Author"><li itemProp="author" itemScope="" itemType="https://schema.org/Person"><a href="/search?q=author:(Doe, Jane, X)&amp;t=s-7" class="styles-link-ezM5z"><span itemProp="name">Doe  Jane, X</span></a></li></ol></dd></div>${item(
        'b',
        'venue',
        'Publication venue',
        ''
      )}${item(
        'b',
        'publication-date',
        'Publication date',
        '2020',
        ' itemProp="datePublished"'
      )}${item(
        'b',
        'field',
        'Field of study',
        '',
        ' itemProp="about"'
      )}</dl><figure class="styles-thumbnail-1xurx"><a href="https://x.org/a"><img itemProp="image" alt="" loading="lazy"/>${caption(
        'Full text link'
      )}</a></figure><div class="styles-content-35LN7" itemProp="abstract"><span>abs</span></div><div class="styles-footnote-2WLsl"><div itemProp="publisher" itemScope="" itemType="https://schema.org/Organization" class="styles-data-provider-DvgWY"><a href="/data-providers/1?t=s-7" class="styles-repository-link-xUkbI"><span itemProp="name">P1</span></a></div></div></div>`
    )
    const head = (element) => markup(element).match(/^<div class="([^"]*)"/)[1]
    const fig = (element) =>
      markup(element).match(/<figure[^>]*>(.*)<\/figure>/)[1]
    // className as a classNames instance; an empty instance adds no space
    expect(
      head(<R id="c" className={impl.classNamesNamespace.use('z')} />)
    ).toBe(`${card} ${container} styles-full-text-missing-itR-a z`)
    expect(head(<R id="c" className={impl.classNamesNamespace.use()} />)).toBe(
      `${card} ${container} styles-full-text-missing-itR-a`
    )
    // a link containing 'core' is hosted ("Get PDF"); no link with a title is
    // "No full text"; isRecommended false adds nothing
    const hosted = { title: 'H', fullTextLink: '//core.ac.uk/x' }
    expect(head(<R id="d" data={hosted} />)).toBe(
      `${card} ${container} styles-full-text-hosted-Zi-vo`
    )
    expect(fig(<R id="d" data={hosted} />)).toBe(
      `<a href="//core.ac.uk/x"><img itemProp="image" alt="" loading="lazy"/>${caption(
        'Get PDF'
      )}</a>`
    )
    expect(fig(<R id="d" data={{ title: 'M', isRecommended: false }} />)).toBe(
      `<a><img itemProp="image" alt="" loading="lazy"/>${caption(
        'No full text'
      )}</a>`
    )
    // no metadataLink: the title is plain text; renderRedirectLink without
    // searchId (or searchId without renderRedirectLink) gives plain links
    const plain = {
      workId: 9,
      title: 'Plain $x$',
      author: [{ name: 'A, B' }],
      dataProviders: [{ id: 3, name: 'P3' }],
    }
    for (const props of [{ renderRedirectLink: true }, { searchId: 's' }]) {
      const html = markup(<R id="e" useLogo={false} {...props} data={plain} />)
      expect(html).toMatch(
        '<h3 class="styles-title-1k6Ib" itemProp="name">Plain $x$</h3>'
      )
      expect(html).toMatch('href="/search?q=author:(A, B)" class=')
      expect(html).toMatch('href="/data-providers/3" class=')
    }
    // logos: one request per provider; a 404 and a failed fetch show no
    // logo, the failure is logged with console.log
    const { http, HttpResponse } = require('msw')
    const missing = 'https://api.core.ac.uk/data-providers/4/logo'
    const failing = 'https://api.core.ac.uk/data-providers/5/logo'
    server.use(
      http.get(missing, () => new HttpResponse(null, { status: 404 })),
      http.get(failing, () => HttpResponse.error())
    )
    const logged = jest.spyOn(console, 'log').mockImplementation(() => {})
    let view
    try {
      view = await mount(
        <R
          id="f"
          data={{
            title: 'L',
            dataProviders: [
              PROVIDER_A,
              { id: 4, name: 'Missing' },
              { id: 5, name: 'E' },
            ],
          }}
        />
      )
      expect(logged).toHaveBeenCalledTimes(1)
      expect(logged.mock.calls[0][0]).toBeInstanceOf(TypeError)
    } finally {
      logged.mockRestore()
    }
    const a = `https://api.core.ac.uk/data-providers/${PROVIDER_A.id}/logo`
    expect(requests.map((r) => r.url)).toEqual([a, missing, failing])
    // DU-13 is antd (7.2.DU-13): its wrappers are OD-28(c)(b)
    expect(
      census.withoutUnitWrappers(
        view.container.querySelector('header').lastChild
      ).outerHTML
    ).toBe(
      `<div class="group-group-2Ka5T"><div class="data-provider-sm-6ZNTy data-provider-circle-1YXHk"><img alt="${PROVIDER_A.name}" class="data-provider-image-2JFrU" src="${a}"></div></div>`
    )
    view.unmount()
    // a ref is spread with the other props into the Card
    const ref = React.createRef()
    view = await mount(<R id="g" ref={ref} useLogo={false} />)
    expect(ref.current).toBe(view.container.firstChild)
    view.unmount()
    // a plain function; the statics in the package's order
    expect(typeof R).toBe('function')
    expect(R.name).toBe('SearchResult')
    expect(R.displayName).toBe('SearchResult')
    expect(Object.keys(R)).toEqual(['displayName', 'propTypes'])
    expect(Object.keys(Reflect.get(R, 'propTypes'))).toEqual([
      'id',
      'searchId',
      'useLogo',
      'renderRedirectLink',
      'data',
    ])
    expect(R.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 useCookie: absent cookies give the declared defaults, "true"/"false" become booleans, other values stay strings', async () => {
    const Probe = ({ name }) => (
      <output data-name={name}>{String(impl.useCookie(name))}</output>
    )
    const probe = async () => {
      const view = await mount(
        <I.CookiesProvider>
          <Probe name="essential_cookies_allowed" />
          <Probe name="analytics_cookies_allowed" />
          <Probe name="other_cookie" />
        </I.CookiesProvider>
      )
      const values = Array.from(view.container.querySelectorAll('output')).map(
        (o) => o.textContent
      )
      view.unmount()
      return values
    }
    expect(await probe()).toEqual(['false', 'false', 'undefined'])
    document.cookie = 'essential_cookies_allowed=true; path=/'
    document.cookie = 'analytics_cookies_allowed=false; path=/'
    document.cookie = 'other_cookie=abc; path=/'
    expect(await probe()).toEqual(['true', 'false', 'abc'])
  })

  test('T-417 c1 @P0 Cookies (DU-17): popup markup, the two buttons and their cookie writes, useCookie re-renders, "false" and other strings, CookiesProvider identity and statics', async () => {
    const writes = []
    const setter = jest
      .spyOn(document, 'cookie', 'set')
      .mockImplementation(function set(value) {
        writes.push(value)
        Reflect.apply(
          Object.getOwnPropertyDescriptor(Document.prototype, 'cookie').set,
          this,
          [value]
        )
      })
    const Probe = ({ name }) => (
      <output data-name={name}>{String(impl.useCookie(name))}</output>
    )
    const values = () =>
      Array.from(document.querySelectorAll('output')).map(
        (o) => `${o.dataset.name}=${o.textContent}`
      )
    const page = () => (
      <I.CookiesProvider>
        <Probe name="essential_cookies_allowed" />
        <Probe name="analytics_cookies_allowed" />
        <I.Cookies />
      </I.CookiesProvider>
    )
    const popup = () => document.getElementById('cookies-popup')
    const prevented = []
    const onClick = (e) => prevented.push(e.defaultPrevented)
    document.addEventListener('click', onClick)
    try {
      // the popup: a classNames instance as the root class, the vendored
      // Link and Button, the agree button's id is the joined name list
      let view = await mount(page())
      // DU-03 is antd (7.2.DU-03): its class tokens are OD-28(c)(b)
      expect(census.withoutUnitWrappers(popup()).outerHTML).toBe(
        '<div class="cookies-popup-2NSSr" id="cookies-popup"><div class="cookies-popup-body-1VEen"><p>We use cookies to improve our website.</p><a href="/cookies" class="cookies-popup-link-o-JpP">Learn more</a></div><div class="cookies-popup-actions-qIUXY"><button class="button-button-3fr3r button-outlined-3dJXM cookies-popup-button-17h9a" id="essential_cookies_allowed">Essential cookies only</button><button class="button-button-3fr3r button-contained-pmIp- cookies-popup-button-17h9a" id="essential_cookies_allowed,analytics_cookies_allowed">I agree</button></div></div>'
      )
      expect(values()).toEqual([
        'essential_cookies_allowed=false',
        'analytics_cookies_allowed=false',
      ])
      expect(writes).toEqual([])
      // essential only: both names removed (without a path: the current
      // path's cookie only, an existing bug), then essential set for a year
      // on /
      let user = census.userSetup()
      await user.click(screen.getByText('Essential cookies only'))
      await settle()
      expect(prevented).toEqual([true])
      expect(writes).toEqual([
        'essential_cookies_allowed=; Max-Age=0; Expires=Sun, 01 Feb 1970 00:00:01 GMT',
        'analytics_cookies_allowed=; Max-Age=0; Expires=Sun, 01 Feb 1970 00:00:01 GMT',
        'essential_cookies_allowed=true; Max-Age=31536000; Path=/',
      ])
      expect(popup()).toBeNull()
      expect(values()).toEqual([
        'essential_cookies_allowed=true',
        'analytics_cookies_allowed=false',
      ])
      view.unmount()
      // I agree: both removed, then both set
      census.resetEnvironment()
      writes.length = 0
      prevented.length = 0
      view = await mount(page())
      expect(popup()).not.toBeNull()
      user = census.userSetup()
      await user.click(screen.getByText('I agree'))
      await settle()
      expect(prevented).toEqual([true])
      expect(writes).toEqual([
        'essential_cookies_allowed=; Max-Age=0; Expires=Sun, 01 Feb 1970 00:00:01 GMT',
        'analytics_cookies_allowed=; Max-Age=0; Expires=Sun, 01 Feb 1970 00:00:01 GMT',
        'essential_cookies_allowed=true; Max-Age=31536000; Path=/',
        'analytics_cookies_allowed=true; Max-Age=31536000; Path=/',
      ])
      expect(popup()).toBeNull()
      expect(values()).toEqual([
        'essential_cookies_allowed=true',
        'analytics_cookies_allowed=true',
      ])
      view.unmount()
      // "false" is false (popup), any other string is truthy (no popup)
      census.resetEnvironment()
      document.cookie = 'essential_cookies_allowed=false; path=/'
      view = await mount(page())
      expect(popup()).not.toBeNull()
      view.unmount()
      census.resetEnvironment()
      document.cookie = 'essential_cookies_allowed=abc; path=/'
      view = await mount(page())
      expect(popup()).toBeNull()
      expect(values()[0]).toBe('essential_cookies_allowed=abc')
      view.unmount()
    } finally {
      document.removeEventListener('click', onClick)
      setter.mockRestore()
    }
    // CookiesProvider is react-cookie's own (one context with the vendored
    // units); Cookies is a plain function without statics
    expect(I.CookiesProvider).toBe(require('react-cookie').CookiesProvider)
    expect(I.Cookies.name).toBe('Cookies')
    expect(Object.keys(I.Cookies)).toEqual([])
    expect(impl.useCookie.name).toBe('useCookie')
    expect(Object.keys(impl.useCookie)).toEqual([])
  })

  test('T-417 c1 @P0 Footer (DU-18): the hard-coded markup and links (D15), className join, ignored props, ref and statics', async () => {
    // (DU-05 is antd since 7.2.DU-05: the Links' antd class tokens are
    // OD-28(c)(b))
    const markup = (element) =>
      census.markupWithoutAntdTokens(
        ReactDOMServer.renderToStaticMarkup(element)
      )
    // everything after the root tag: the logos section, the three menus
    // (their ul class is "undefined ", the paragraph and the card content
    // have no class: existing bugs, kept), the card, the social links and
    // the bottom links
    const BODY = [
      '<div class="footer-container-1XrUr"><div class="footer-section-logos-1',
      '_Ejr"><div class="footer-logos-28CCb"><a href="https://core.ac.uk"><sv',
      'g class="icon-icon-35iz- footer-footer-main-logo-1jMdX" role="img" ari',
      'a-label="core logo" width="24" height="24"><use href="/static/search/i',
      'cons.svg#coreLogo"></use></svg></a></div><p>CORE (COnnecting REpositor',
      'ies) is a not-for-profit service supported by <a href="https://core.ac',
      '.uk/governance/supporters#membership-list"><span>CORE Members.</span><',
      '/a></p></div><menu class="footer-menu-2JIRS"><div><h6 class="footer-me',
      'nu-title-2NNki">Product</h6><ul class="undefined "><li class="footer-i',
      'tem-1F33t"><a href="/services">Services</a></li><li class="footer-item',
      '-1F33t"><a href="/membership">Membership</a></li><li class="footer-ite',
      'm-1F33t"><a href="/sponsorship">Sponsorship</a></li><li class="footer-',
      'item-1F33t"><a href="/innovations/labs">Labs</a></li></ul></div><div><',
      'h6 class="footer-menu-title-2NNki">Organisation</h6><ul class="undefin',
      'ed "><li class="footer-item-1F33t"><a href="/about">About us</a></li><',
      'li class="footer-item-1F33t"><a href="/about#our-mission">Governance</',
      'a></li><li class="footer-item-1F33t"><a href="/about#team">Team</a></l',
      'i><li class="footer-item-1F33t"><a href="/benefits">Data providers</a>',
      '</li></ul></div><div><h6 class="footer-menu-title-2NNki">Support</h6><',
      'ul class="undefined "><li class="footer-item-1F33t"><a href="/terms">T',
      'erms</a></li><li class="footer-item-1F33t"><a href="/faq">FAQs</a></li',
      '><li class="footer-item-1F33t"><a href="https://blog.core.ac.uk/">Blog',
      '</a></li><li class="footer-item-1F33t"><a href="/about#contact">Contac',
      't us</a></li></ul></div></menu><div class="footer-section-card-3esBH">',
      '<div class="footer-card-1yZdd"><div><h6 class="footer-card-title-3Uaog',
      '">Writing about CORE?</h6><p class="footer-card-desc-30YMW">Discover o',
      'ur <a href="/about/research-outputs">research outputs</a> and cite our',
      ' work.</p> </div><svg class="icon-icon-35iz- footer-card-img-o-6kR" ro',
      'le="img" aria-label="writing" width="24" height="24"><use href="/stati',
      'c/search/icons.svg#writing"></use></svg></div><div class="footer-conta',
      'ct-wrapper-17ZHP"><span class="footer-contact-2b5lt">Follow us:</span>',
      '<div class="footer-footer-icons-2NPaF"><a href="https://twitter.com/oa',
      'core" target="_blank"><svg class="icon-icon-35iz- footer-footer-icon-2',
      'g_ak" role="img" aria-label="twitter" width="24" height="24"><use href',
      '="/static/search/icons.svg#twitter"></use></svg></a><a href="https://w',
      'ww.linkedin.com/company/coreoa" target="_blank"><svg class="icon-icon-',
      '35iz- footer-footer-icon-2g_ak" role="img" aria-label="linkedin" width',
      '="24" height="24"><use href="/static/search/icons.svg#linkedin"></use>',
      '</svg></a><a href="https://github.com/oacore" target="_blank"><svg cla',
      'ss="icon-icon-35iz- footer-footer-icon-2g_ak" role="img" aria-label="g',
      'ithub" width="24" height="24"><use href="/static/search/icons.svg#gith',
      'ub"></use></svg></a></div></div></div></div><div class="footer-bottom-',
      '3E5D_"><a href="/accessibility" class="footer-bottom-link-PaLMR">Acces',
      'sibility</a><a href="/cookies" class="footer-bottom-link-PaLMR">Cookie',
      's</a><a href="/privacy" class="footer-bottom-link-PaLMR">Privacy</a></',
      'div></footer>',
    ].join('')
    const root = (cls) => `<footer class="${cls}" id="footer">${BODY}`
    const footer = 'footer-footer-7joNV'
    expect(markup(<I.Footer />)).toBe(root(footer))
    // className is joined after the root class, also as a classNames
    // instance; an empty instance adds no trailing space
    expect(markup(<I.Footer className="x y" />)).toBe(root(`${footer} x y`))
    expect(
      markup(<I.Footer className={impl.classNamesNamespace.use('z')} />)
    ).toBe(root(`${footer} z`))
    expect(
      markup(<I.Footer className={impl.classNamesNamespace.use()} />)
    ).toBe(root(footer))
    // every other prop is dropped, children too
    expect(
      markup(
        <I.Footer id="other" role="none" data-x="1" style={{ color: 'red' }}>
          text
        </I.Footer>
      )
    ).toBe(root(footer))
    // the client render gives the same markup and logs nothing; a ref does
    // not reach the element
    const ref = React.createRef()
    const view = await mount(<I.Footer ref={ref} />)
    expect(ref.current).toBeNull()
    expect(census.markupWithoutAntdTokens(view.container.innerHTML)).toBe(
      root(footer)
    )
    expect(requests).toEqual([])
    view.unmount()
    // a plain function component with displayName only
    expect(typeof I.Footer).toBe('function')
    expect(I.Footer.name).toBe('Footer')
    expect(I.Footer.displayName).toBe('Footer')
    expect(Object.keys(I.Footer)).toEqual(['displayName'])
    expect(I.Footer.defaultProps).toBeUndefined()
  })

  test('T-417 c1 @P0 Select, Header and DesignProvider (DU-08, DU-09, DU-10): one context, keyboard and mouse selection, fast typing, the advanced-search prefill, the window mouseup listener and statics', async () => {
    const ctx = {
      calls: [],
      spy: (name) => (data) => ctx.calls.push([name, data]),
    }
    const user = census.userSetup()
    const inputValue = () => screen.getByRole('combobox').value
    const menuClass = () =>
      document
        .getElementById('suggestion-results-du-select')
        .getAttribute('class')

    // keyboard: ArrowDown takes the first option, the next one the second,
    // ArrowUp goes back; Enter closes the menu and reports the active option
    let view = await mount(
      <SelectHarness I={I} ctx={ctx} options={optionList(4)} initial="" />
    )
    const input = screen.getByRole('combobox')
    await user.click(input)
    await settle()
    expect(menuClass()).toMatch(/select-show-/)
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{ArrowDown}{ArrowDown}')
    await settle()
    expect(inputValue()).toBe('Option 3')
    expect(input.getAttribute('aria-activedescendant')).toBe(
      'suggestion-result-du-select-3'
    )
    ctx.calls.length = 0
    await user.keyboard('{Enter}')
    await settle()
    expect(menuClass()).not.toMatch(/select-show-/)
    expect(ctx.calls.filter(([n]) => n === 'onChange')).toEqual([
      ['onChange', { value: 'Option 3', id: 3 }],
    ])
    view.unmount()

    // mouse: mousedown then mouseup on the same option selects it; a mouseup
    // on another option does not; a mouseup outside the select closes the menu
    ctx.calls.length = 0
    view = await mount(
      <SelectHarness I={I} ctx={ctx} options={optionList(4)} initial="" />
    )
    await user.click(screen.getByRole('combobox'))
    await settle()
    const options = screen.getAllByRole('option')
    await act(async () => {
      options[0].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    })
    await act(async () => {
      options[1].dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    })
    await settle()
    expect(inputValue()).toBe('')
    await act(async () => {
      options[1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    })
    await act(async () => {
      options[1].dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    })
    await settle()
    expect(inputValue()).toBe('Option 2')
    expect(ctx.calls.filter(([n]) => n === 'onChange')).toEqual([
      ['onChange', { value: 'Option 2', id: 2, customValue: false }],
    ])
    view.unmount()

    // fast typing keeps every character and reports each value (CS-R19-7)
    ctx.calls.length = 0
    view = await mount(
      <SelectHarness I={I} ctx={ctx} options={[]} initial="" />
    )
    await user.click(screen.getByRole('combobox'))
    await user.keyboard('abcdef')
    await settle()
    expect(inputValue()).toBe('abcdef')
    expect(
      ctx.calls.filter(([n]) => n === 'onInput').map(([, d]) => d.value)
    ).toEqual(['', 'a', 'ab', 'abc', 'abcd', 'abcde', 'abcdef'])
    view.unmount()

    // one window mouseup listener (capture false), added on mount and the same
    // function removed on unmount
    const add = jest.spyOn(window, 'addEventListener')
    const remove = jest.spyOn(window, 'removeEventListener')
    view = await mount(
      <SelectHarness I={I} ctx={ctx} options={[]} initial="" />
    )
    const added = add.mock.calls.filter(([type]) => type === 'mouseup')
    expect(added.map((c) => c.length)).toEqual([2])
    view.unmount()
    const removed = remove.mock.calls.filter(([type]) => type === 'mouseup')
    expect(removed.map((c) => c[1])).toEqual([added[0][1]])
    add.mockRestore()
    remove.mockRestore()

    // the header search bar: useSearchBar under DesignProvider configures the
    // header's bar through one context; the advanced-search panel opens from
    // "How to search?", and "search by doi" prefills the input, focuses it and
    // closes the panel
    ctx.calls.length = 0
    view = await mount(
      <I.DesignProvider>
        <HeaderPage
          I={I}
          config={headerConfig(ctx, {
            useAdvancedSearch: true,
            searchBarProps: { label: 'Search papers', changeOnBlur: false },
          })}
          isHidden={false}
        />
      </I.DesignProvider>
    )
    const bar = screen.getByRole('combobox')
    expect(bar.id).toBe('select-app-bar-search')
    expect(screen.queryByText('How to search?')).not.toBeNull()
    await user.click(bar)
    await settle()
    await user.click(screen.getByText('How to search?'))
    await settle()
    expect(screen.queryByText(/To refine your searches/)).not.toBeNull()
    await user.click(screen.getByRole('button', { name: 'search by doi' }))
    await settle()
    expect(bar.value).toBe('doi:" "')
    expect(document.activeElement).toBe(bar)
    expect(screen.queryByText(/To refine your searches/)).toBeNull()
    view.unmount()

    // without a provider the header renders no bar and nothing is logged
    const logs = expectConsole()
    try {
      view = await mount(
        <HeaderPage I={I} config={headerConfig(ctx)} isHidden={false} />
      )
      expect(screen.queryByRole('combobox')).toBeNull()
      view.unmount()
      view = await mount(
        <I.DesignProvider>
          <p>child</p>
        </I.DesignProvider>
      )
      expect(view.container.innerHTML).toBe('<p>child</p>')
      view.unmount()
    } finally {
      logs.restore()
    }
    expect(logs.lines).toEqual([])

    // statics and names
    expect(typeof I.Header).toBe('function')
    expect(I.Header.name).toBe('Header')
    expect(I.Header.displayName).toBe('Header')
    expect(Object.keys(I.Header)).toEqual(['displayName', 'useSearchBar'])
    expect(I.Header.useSearchBar.name).toBe('useSearchBar')
    expect(typeof I.DesignProvider).toBe('function')
    expect(I.DesignProvider.name).toBe('DesignProvider')
    expect(Object.keys(I.DesignProvider)).toEqual(['displayName'])
    expect(I.DesignProvider.displayName).toBe('DesignProvider')
    expect(I.Select.$$typeof).toBe(Symbol.for('react.memo'))
    expect(Object.keys(I.Select)).toEqual([
      '$$typeof',
      'type',
      'compare',
      'propTypes',
      'Option',
    ])
    expect(Object.keys(Reflect.get(I.Select, 'propTypes'))).toEqual([
      'id',
      'label',
      'value',
      'onInput',
      'onChange',
      'changeOnBlur',
      'className',
      'selectMenuClassName',
      'prependIcon',
      'prependIconClassName',
      'clearButton',
      'clearButtonClassName',
      'clearOnFocus',
      'placeholder',
      'appendText',
      'useAdvancedSearch',
      'variant',
    ])
    expect(I.Select.type.name).toBe('')
    expect(I.Select.Option.$$typeof).toBe(Symbol.for('react.memo'))
    expect(Object.keys(I.Select.Option)).toEqual([
      '$$typeof',
      'type',
      'compare',
      'propTypes',
    ])
    expect(Object.keys(Reflect.get(I.Select.Option, 'propTypes'))).toEqual([
      'id',
      'className',
      'icon',
      'selected',
      'customValue',
    ])
    expect(I.Select.Option.displayName).toBe('SelectOption')
    // React names the anonymous inner function after the memo's displayName
    expect(I.Select.Option.type.name).toBe('SelectOption')
  })

  describe('T-417 c1 @P0 preserved behaviours (60 §6)', () => {
    const typeInto = async (user, input, text) => {
      await user.click(input)
      await user.keyboard(text)
      await settle()
    }

    test('T-417 c1 @P0 row 1 Q-084: the search bar spreads searchBarProps after the computed changeOnBlur (blur submits below 500 px unless the page passes changeOnBlur)', async () => {
      const run = async ({ width, searchBarProps }) => {
        Object.defineProperty(window, 'innerWidth', {
          configurable: true,
          writable: true,
          value: width,
        })
        const calls = []
        const config = headerConfig(
          {
            spy:
              () =>
              (...args) =>
                calls.push(args),
          },
          searchBarProps ? { searchBarProps } : {}
        )
        const view = await mount(
          <I.DesignProvider>
            <HeaderPage I={I} config={config} isHidden={false} />
          </I.DesignProvider>
        )
        const user = census.userSetup()
        const input = screen.getByRole('combobox')
        await typeInto(user, input, 'abc')
        calls.length = 0
        await act(async () => {
          input.blur()
        })
        await settle()
        view.unmount()
        return calls
      }
      // /data-providers/ (no changeOnBlur in searchBarProps)
      expect(await run({ width: 1024 })).toEqual([])
      expect(await run({ width: 499 })).toEqual([['abc']])
      // /search/ passes changeOnBlur: false, which wins over the width
      const searchProps = {
        label: 'Search',
        prependIcon: '#magnify',
        changeOnBlur: false,
      }
      expect(await run({ width: 499, searchBarProps: searchProps })).toEqual([])
      // and true wins over a wide window
      expect(
        await run({
          width: 1024,
          searchBarProps: { ...searchProps, changeOnBlur: true },
        })
      ).toEqual([['abc']])
    })

    test('T-417 c1 @P0 row 2: header menus close through a document.body click listener (outside the header or on a link)', async () => {
      const user = census.userSetup()
      await mount(<I.Header id="du-header" />)
      const services = screen.getByRole('button', { name: 'Services' })
      await user.click(services)
      await settle()
      expect(services.getAttribute('aria-expanded')).toBe('true')
      expect(
        document.getElementById('du-header').getAttribute('class')
      ).toMatch(/styles-expanded-/)
      await user.click(document.body)
      await settle()
      expect(services.getAttribute('aria-expanded')).toBe('false')
      await user.click(services)
      await settle()
      expect(services.getAttribute('aria-expanded')).toBe('true')
      await user.click(screen.getByRole('link', { name: 'API' }))
      await settle()
      expect(services.getAttribute('aria-expanded')).toBe('false')
      // another menu title switches the open menu
      await user.click(services)
      await user.click(screen.getByRole('button', { name: 'About' }))
      await settle()
      expect(services.getAttribute('aria-expanded')).toBe('false')
      expect(
        screen
          .getByRole('button', { name: 'About' })
          .getAttribute('aria-expanded')
      ).toBe('true')
    })

    test('T-417 c1 @P0 row 3 Q-047: useOutsideClick is called only while isHidden, so flipping isHidden on a mounted header crashes the search bar', async () => {
      const config = headerConfig({ spy: () => () => {} })
      const Page = ({ hidden }) => (
        <Boundary>
          <HeaderPage I={I} config={config} isHidden={hidden} />
        </Boundary>
      )
      const Root = ({ hidden }) => (
        <I.DesignProvider>
          <Page hidden={hidden} />
        </I.DesignProvider>
      )
      const logs = expectConsole()
      try {
        const view = await mount(<Root hidden />)
        expect(screen.getByRole('img', { name: 'Search icon' })).toBeTruthy()
        await act(async () => {
          view.rerender(<Root hidden={false} />)
        })
        await settle()
        expect(screen.getByTestId('boundary').textContent).toBe(
          'Rendered fewer hooks than expected. This may be caused by an accidental early return statement.'
        )
      } finally {
        logs.restore()
      }
      expect(
        logs.lines.some((l) => /Rendered fewer hooks than expected/.test(l))
      ).toBe(true)
    })

    test('T-417 c1 @P0 row 4 Q-089: the header renders the id about-title twice (menu title and group title)', async () => {
      await mount(<I.Header id="du-header" />)
      const dup = Array.from(document.querySelectorAll('[id="about-title"]'))
      expect(dup.map((e) => e.tagName.toLowerCase())).toEqual(['button', 'h3'])
    })

    test('T-417 c1 @P0 row 5 Q-068: the advanced-search stylesheet of the closure resets every ul globally', () => {
      // the app's owned copy beside the DU-08 port keeps the rule, and the
      // owned global stylesheet imports it (7.1, 60 §8 trap 10); the
      // package's own file left with the package (7.F)
      const owned = fs.readFileSync(
        path.join(ROOT, 'components/common/select/advanced-search.css'),
        'utf8'
      )
      expect(owned).toMatch(
        /(^|\n)ul\{\n {2}padding:0;\n {2}margin:0;\n {2}list-style:none;\n\}/
      )
      expect(
        fs.readFileSync(path.join(ROOT, 'styles/global/index.css'), 'utf8')
      ).toMatch(
        /@import "\.\.\/\.\.\/components\/common\/select\/advanced-search\.css";/
      )
    })

    test('T-417 c1 @P0 row 6 Q-085 Q-068: modal z 1030 under the header z 10000, mount = open, focus lock with return, body overflow hidden then unset, Esc only with focus inside, aria-label twice, the first-render onClose', async () => {
      // the frozen copies of the package's modal and header stylesheets
      expect(css('components/common/modal/modal.css')).toMatch(
        /\.modal-overlay-root-[\w-]+\{[^}]*z-index:calc\(1030\);/
      )
      expect(css('components/layout/header/styles.css')).toMatch(
        /--header-z-index:10000;/
      )
      const first = jest.fn()
      const second = jest.fn()
      const Page = ({ open, onClose }) => (
        <div>
          <button type="button">trigger</button>
          {open && (
            <I.Modal aria-label="Demo modal" onClose={onClose}>
              <I.Modal.Title>Title</I.Modal.Title>
              <I.Modal.Content>Content</I.Modal.Content>
            </I.Modal>
          )}
        </div>
      )
      const view = await mount(<Page open={false} onClose={first} />)
      const trigger = screen.getByRole('button', { name: 'trigger' })
      await act(async () => {
        trigger.focus()
      })
      await act(async () => {
        view.rerender(<Page open onClose={first} />)
      })
      await settle()
      // mounted = open, portal into #modal-root
      const dialog = screen.getByRole('dialog')
      expect(document.getElementById('modal-root').contains(dialog)).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')
      // the rest props reach the overlay and the dialog
      expect(
        Array.from(document.querySelectorAll('[aria-label="Demo modal"]')).map(
          (e) => e.getAttribute('role') || e.tagName.toLowerCase()
        )
      ).toEqual(['div', 'dialog'])
      // focus is locked inside (close button first)
      expect(dialog.contains(document.activeElement)).toBe(true)
      expect(document.activeElement.getAttribute('aria-label')).toBe('Close')
      // the handlers keep the first onClose
      await act(async () => {
        view.rerender(<Page open onClose={second} />)
      })
      await settle()
      const user = census.userSetup()
      await user.keyboard('{Escape}')
      expect(first).toHaveBeenCalledTimes(1)
      expect(second).not.toHaveBeenCalled()
      // the close button reads the current prop
      await user.click(screen.getByRole('button', { name: 'Close' }))
      expect(second).toHaveBeenCalledTimes(1)
      // Esc with the focus outside the overlay does nothing
      await act(async () => {
        document.activeElement.blur()
      })
      await act(async () => {
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
        )
      })
      expect(first).toHaveBeenCalledTimes(1)
      // unmount: overflow unset, focus back on the trigger, root kept
      await act(async () => {
        view.rerender(<Page open={false} onClose={second} />)
      })
      await settle()
      expect(document.body.style.overflow).toBe('unset')
      expect(document.activeElement).toBe(trigger)
      expect(document.getElementById('modal-root')).not.toBeNull()
    })

    test('T-417 c1 @P0 row 6 Q-085: hideManually renders no close button and ignores Esc and the overlay', async () => {
      const onClose = jest.fn()
      await mount(
        <I.Modal aria-labelledby="t" hideManually onClose={onClose}>
          <I.Modal.Title id="t">Manual</I.Modal.Title>
          <I.Button>Inside</I.Button>
        </I.Modal>
      )
      expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
      const user = census.userSetup()
      await user.keyboard('{Escape}')
      await user.click(screen.getByRole('dialog').parentElement)
      expect(onClose).not.toHaveBeenCalled()
    })

    test('T-417 c1 @P0 row 7 Q-070 Q-051: the consent popup renders without essential_cookies_allowed, only when window exists, and not on /cookies', async () => {
      const shown = async () => {
        const view = await mount(
          <I.CookiesProvider>
            <I.Cookies />
          </I.CookiesProvider>
        )
        const popup = document.getElementById('cookies-popup')
        view.unmount()
        return popup !== null
      }
      expect(await shown()).toBe(true)
      document.cookie = 'analytics_cookies_allowed=true; path=/'
      expect(await shown()).toBe(true)
      document.cookie = 'essential_cookies_allowed=true; path=/'
      expect(await shown()).toBe(false)
      census.resetEnvironment()
      window.history.replaceState(null, '', '/cookies')
      expect(await shown()).toBe(false)
      // server render (Node, no window): nothing
      // (the port in plain Node: SWC compiles its TypeScript, antd and
      // @rc-component/portal load their CommonJS builds as under Jest)
      const script = [
        "const Module = require('module')",
        "const swc = require('@swc/core')",
        "const compile = (m, f) => m._compile(swc.transformFileSync(f, { jsc: { parser: { syntax: 'typescript', tsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' }, module: { type: 'commonjs' } }).code, f)",
        "require.extensions['.ts'] = compile",
        "require.extensions['.tsx'] = compile",
        "require.extensions['.css'] = () => {}",
        'const resolve = Module._resolveFilename',
        "Module._resolveFilename = function (request, ...rest) { return resolve.call(this, request.replace(/^(antd|@rc-component\\/portal|@ant-design\\/icons)\\/es\\//, '$1/lib/'), ...rest) }",
        "const React = require('react')",
        "const { renderToString } = require('react-dom/server')",
        "const Cookies = require('components/common/cookies').default",
        "const Provider = require('components/common/cookies/cookies-provider').default",
        'process.stdout.write(JSON.stringify(renderToString(React.createElement(Provider, null, React.createElement(Cookies)))))',
      ].join(';')
      const ssr = execFileSync(process.execPath, ['-e', script], {
        cwd: ROOT,
        encoding: 'utf8',
        env: {
          PATH: process.env.PATH,
          NODE_ENV: 'production',
          NODE_PATH: ROOT,
        },
      })
      expect(JSON.parse(ssr)).toBe('')
    })

    test('T-417 c1 @P0 row 8 Q-072 c1 c2: Card passes tag to its root; the HTML parser hoists the inner anchors (0 inside without JS), and React 19 hydration reports a hydration error and renders the card on the client', async () => {
      const card = (
        <I.Card tag="a" href="/download/1.pdf" variant="outlined">
          <I.Button tag="a" href="/reader/1" variant="contained">
            Read
          </I.Button>
          <I.Button tag="a" href="/download/1">
            Download
          </I.Button>
        </I.Card>
      )
      const html = ReactDOMServer.renderToString(card)
      // DU-04 is antd (7.2.DU-04): antd's class token on the root is
      // OD-28(c)(b)
      expect(census.markupWithoutAntdTokens(html)).toMatch(
        /^<a class="card-container-[\w-]+ card-outlined-/
      )
      const box = document.createElement('div')
      document.body.appendChild(box)
      box.innerHTML = html
      const inner = () => box.firstElementChild.querySelectorAll('a').length
      expect(box.querySelectorAll('a')).toHaveLength(3)
      expect(inner()).toBe(0)
      const logs = expectConsole()
      // React 19 reports the recoverable hydration error as a window `error`
      // event (no reportError in jsdom; React 18 logged it instead)
      const reported = []
      const onError = (event) => {
        reported.push(String(event.error && event.error.message))
        event.preventDefault()
      }
      window.addEventListener('error', onError)
      let root
      try {
        await act(async () => {
          root = hydrateRoot(box, card)
        })
      } finally {
        window.removeEventListener('error', onError)
        logs.restore()
      }
      expect(inner()).toBe(2)
      expect(box.children).toHaveLength(1)
      expect(reported).toHaveLength(1)
      expect(reported[0]).toMatch(
        /^Hydration failed because the server rendered HTML didn't match the client/
      )
      // development builds of React 19 log these lines (React 18: 7 lines,
      // AD-170); production builds print no warning and report the failed
      // hydration as a minified React error (T-802 du-04-tag-a, TC-5)
      expect(logs.lines).toEqual([
        'error In HTML, <a> cannot be a descendant of <a>.',
        'error <a> cannot contain a nested <a>.',
      ])
      act(() => root.unmount())
      // a client render nests them directly
      const view = await (async () => {
        const c = expectConsole()
        try {
          return await mount(card)
        } finally {
          c.restore()
        }
      })()
      expect(view.container.firstElementChild.tagName).toBe('A')
      expect(
        view.container.firstElementChild.querySelectorAll('a')
      ).toHaveLength(2)
    })

    test('T-417 c1 @P0 DU-03 disabled link: a Button link with disabled keeps its href and the disabled attribute, and a click reaches onClick', async () => {
      const clicks = []
      const onClick = (event) => {
        clicks.push(event.currentTarget.getAttribute('href'))
        event.preventDefault()
      }
      const view = await mount(
        <p>
          <I.Button href="/reader/1" disabled onClick={onClick}>
            Read
          </I.Button>
          <I.Button tag="a" href="#next" disabled onClick={onClick}>
            Next
          </I.Button>
        </p>
      )
      const links = [...view.container.querySelectorAll('a')]
      expect(links.map((a) => a.getAttribute('href'))).toEqual([
        '/reader/1',
        '#next',
      ])
      expect(links.map((a) => a.hasAttribute('disabled'))).toEqual([true, true])
      await act(async () => links.forEach((a) => a.click()))
      expect(clicks).toEqual(['/reader/1', '#next'])
      view.unmount()
    })

    test('T-417 c1 @P0 DU-07 change event: TextField and Form.Control pass onChange the browser event, whose target is the live element', async () => {
      const seen = []
      const onChange = (event) => {
        seen.push([
          event.target,
          event.currentTarget,
          event.target.value,
          event.target.form ? event.target.form.id : null,
        ])
      }
      const view = await mount(
        <form id="f">
          <I.TextField id="a" name="a" label="A" value="" onChange={onChange} />
          <I.Form.Control id="b" name="b" value="" onChange={onChange} />
        </form>
      )
      const setValue = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      ).set
      const inputs = [...view.container.querySelectorAll('input')]
      expect(inputs).toHaveLength(2)
      await act(async () =>
        inputs.forEach((input) => {
          setValue.call(input, 'x')
          input.dispatchEvent(new window.Event('input', { bubbles: true }))
        })
      )
      expect(seen).toHaveLength(2)
      seen.forEach(([target, currentTarget, value, form], i) => {
        expect(target === inputs[i]).toBe(true)
        expect(currentTarget === inputs[i]).toBe(true)
        expect([value, form]).toEqual(['x', 'f'])
      })
      view.unmount()
    })

    test('T-417 c1 @P0 row 9 Q-074(b) fixed: a mounted ExpandableList that crosses 4 children rerenders without a hooks-order error (no React #310)', async () => {
      const items = (n) =>
        Array.from({ length: n }, (_, i) => (
          <I.ExpandableList.Item key={i}>{`Item ${i}`}</I.ExpandableList.Item>
        ))
      const List = ({ n }) => (
        <Boundary>
          <I.ExpandableList aria-label="list">{items(n)}</I.ExpandableList>
        </Boundary>
      )
      const hidden = () =>
        Array.from(document.querySelectorAll('li')).map((li) =>
          /expandable-list-hide-/.test(li.getAttribute('class') || '')
        )
      const logs = expectConsole()
      try {
        // 4 -> 5: the list grows past 4 on a mounted instance
        const view = await mount(<List n={4} />)
        expect(screen.queryByRole('button')).toBeNull()
        await act(async () => {
          view.rerender(<List n={5} />)
        })
        expect(screen.queryByTestId('boundary')).toBeNull()
        expect(screen.getByTitle('Show more').textContent).toBe('+3\u00a0more')
        expect(hidden()).toEqual([false, false, false, true, true, true])
        view.unmount()
        // 6 -> 3: the list shrinks to 4 or fewer on a mounted instance
        const back = await mount(<List n={6} />)
        await act(async () => {
          back.rerender(<List n={3} />)
        })
        expect(screen.queryByTestId('boundary')).toBeNull()
        expect(screen.queryByRole('button')).toBeNull()
        expect(hidden()).toEqual([false, false, false])
        back.unmount()
        expect(logs.lines).toEqual([])
      } finally {
        logs.restore()
      }
    })

    test('T-417 c1 @P0 row 9: more than 4 items show 2 and "+N more"; focusing the button expands and moves the focus to the third item', async () => {
      await mount(
        <I.ExpandableList aria-label="list">
          {['a', 'b', 'c', 'd', 'e'].map((t) => (
            <I.ExpandableList.Item key={t}>
              <a href={`/search/?q=${t}`}>{t}</a>
            </I.ExpandableList.Item>
          ))}
        </I.ExpandableList>
      )
      const more = screen.getByTitle('Show more')
      expect(more.textContent).toBe('+3 more')
      const hidden = Array.from(document.querySelectorAll('li')).map((li) =>
        /expandable-list-hide-/.test(li.getAttribute('class') || '')
      )
      expect(hidden).toEqual([false, false, false, true, true, true])
      await act(async () => {
        more.focus()
      })
      await settle()
      expect(document.activeElement.textContent).toBe('c')
    })

    test('T-417 c1 @P0 row 10 Q-090 (b) E22: one browser GET of api.core.ac.uk/data-providers/{id}/logo per provider per card, no dedupe, no Authorization', async () => {
      const images = () =>
        Array.from(document.querySelectorAll('img[alt]')).map((i) =>
          i.getAttribute('src')
        )
      const view = await mount(
        <div>
          <I.SearchResult id="c1" data={SEARCH_RESULT_DATA} />
          <I.SearchResult
            id="c2"
            data={{ ...SEARCH_RESULT_DATA, dataProviders: [PROVIDER_A] }}
          />
        </div>
      )
      const a = `https://api.core.ac.uk/data-providers/${PROVIDER_A.id}/logo`
      const b = `https://api.core.ac.uk/data-providers/${PROVIDER_B.id}/logo`
      expect(requests).toEqual([
        {
          method: 'GET',
          url: a,
          credentials: 'same-origin',
          authorization: null,
        },
        {
          method: 'GET',
          url: b,
          credentials: 'same-origin',
          authorization: null,
        },
        {
          method: 'GET',
          url: a,
          credentials: 'same-origin',
          authorization: null,
        },
      ])
      // a recorded 200 answer shows the logo with the request URL as src
      // (each card also shows its thumbnail after the logos)
      const thumb = SEARCH_RESULT_DATA.thumbnailUrl
      expect(images()).toEqual([a, b, thumb, a, thumb])
      view.unmount()
      // useLogo={false}: no request
      requests.length = 0
      await mount(
        <I.SearchResult id="c3" useLogo={false} data={SEARCH_RESULT_DATA} />
      )
      expect(requests).toEqual([])
    })

    test('T-417 c1 @P0 row 10 Q-047 Q-090: the logo hooks run inside dataProviders.map, so a different provider count on a mounted card crashes', async () => {
      const Card = ({ providers }) => (
        <Boundary>
          <I.SearchResult
            id="c4"
            data={{ ...SEARCH_RESULT_DATA, dataProviders: providers }}
          />
        </Boundary>
      )
      const logs = expectConsole()
      try {
        const view = await mount(<Card providers={[PROVIDER_A]} />)
        await act(async () => {
          view.rerender(<Card providers={[PROVIDER_A, PROVIDER_B]} />)
        })
        await settle()
        expect(screen.getByTestId('boundary').textContent).toBe(
          'Rendered more hooks than during the previous render.'
        )
      } finally {
        logs.restore()
      }
    })

    test('T-417 c1 @P0 row 11 Q-068: Fieldset marks items[0] active after mount without calling onClick, throws on empty items; its stylesheet keeps @media (--screen-until-desktop)', async () => {
      const onClick = jest.fn()
      const user = census.userSetup()
      const view = await mount(
        <I.Fieldset items={FIELDSET_ITEMS} title="Who" onClick={onClick} />
      )
      const boxes = () =>
        Array.from(view.container.querySelectorAll('fieldset > div > div')).map(
          (b) => /fieldset-box-item-active-/.test(b.getAttribute('class'))
        )
      expect(boxes()).toEqual([true, false, false])
      expect(onClick).not.toHaveBeenCalled()
      await user.click(screen.getByText('Second item'))
      expect(onClick).toHaveBeenCalledWith('secondItem')
      expect(boxes()).toEqual([false, true, false])
      view.unmount()
      const logs = expectConsole()
      try {
        await mount(
          <Boundary>
            <I.Fieldset items={[]} title="Empty" onClick={onClick} />
          </Boundary>
        )
      } finally {
        logs.restore()
      }
      expect(screen.getByTestId('boundary').textContent).toBe(
        "Cannot read properties of undefined (reading 'value')"
      )
      // the frozen copy: the package's --screen-until-desktop custom media
      expect(css('components/common/fieldset/fieldset.css')).toMatch(
        /@media\(max-width:767px\)\{/
      )
    })

    test('T-417 c1 @P0 row 12 R-056: Popover triggers on mouseenter and focus unless visible is given; trigger="click" shows on click only', async () => {
      const user = census.userSetup()
      const tip = () => document.querySelector('[data-tippy-root]')
      const run = async (element, action) => {
        const view = await mount(element)
        await action(screen.getByRole('button'))
        await settle()
        const t = tip()
        const out = t ? t.textContent : null
        view.unmount()
        census.resetEnvironment()
        return out
      }
      const pop = (props) => (
        <I.Popover content="Tip" {...props}>
          <I.Button>Trigger</I.Button>
        </I.Popover>
      )
      expect(await run(pop({}), (b) => user.hover(b))).toBe('Tip')
      expect(
        await run(pop({}), (b) =>
          act(async () => {
            b.focus()
          })
        )
      ).toBe('Tip')
      expect(await run(pop({ visible: false }), (b) => user.hover(b))).toBe(
        null
      )
      expect(await run(pop({ visible: true }), async () => {})).toBe('Tip')
      expect(await run(pop({ trigger: 'click' }), (b) => user.hover(b))).toBe(
        null
      )
      expect(await run(pop({ trigger: 'click' }), (b) => user.click(b))).toBe(
        'Tip'
      )
    })

    test('T-417 c1 @P0 row 15 Q-066: the button focus ring keeps the unresolved color-mod()', () => {
      expect(css('styles/global/pending/elements/button/button.css')).toMatch(
        /color-mod\(var\(--primary\) alpha\(25%\)\)/
      )
    })

    test('T-417 c1 @P0 row 16 Q-067: the production sprite holds the 31 design and 17 app icons (48 symbols; office-building, account and open-in-new twice; no file-check)', () => {
      // design.config.js of the package and of the app built the sprite until
      // 7.F (CS-DSN-7); the production build of both is now committed as
      // public/design/icons.svg, the design list first
      const ids = [
        ...fs
          .readFileSync(
            path.join(ROOT, 'public', 'design', 'icons.svg'),
            'utf8'
          )
          .matchAll(/<symbol\b[^>]*\bid="([^"]*)"/g),
      ].map((m) => m[1])
      expect(ids).toHaveLength(48)
      const design = ids.slice(0, 31)
      const app = ids.slice(31)
      expect(app).toHaveLength(17)
      expect(ids).not.toContain('file-check')
      expect(design.filter((id) => app.includes(id)).sort()).toEqual([
        'account',
        'office-building',
        'open-in-new',
      ])
    })

    test('T-417 c1 @P0 row 17 R-012 R-059: Histoslider and MathMarkdown defaults', () => {
      // React 19 ignores defaultProps on function components: the design
      // applies the same values inside each component (CS-R19-2, CS-R19-3), so
      // a bare element renders the DOM of one that passes them all
      const html = (Component, props) => {
        const view = render(React.createElement(Component, props))
        const out = view.container.innerHTML
        view.unmount()
        return out
      }
      const same = (Component, defaults, bare) => {
        expect(Component.defaultProps).toBeUndefined()
        expect(html(Component, bare)).toBe(
          html(Component, { ...defaults, ...bare })
        )
      }
      same(
        I.Histoslider,
        {
          selectedBarColor: '#EF8237',
          rangeColor: '#b75400',
          unselectedColor: '#E0E0E0',
          showOnDrag: false,
          width: 300,
          height: 200,
          barBorderRadius: 2,
          barPadding: 2,
          padding: 20,
          sliderHeight: 20,
          handleLabelFormat: '0.5P',
          formatLabelFunction: undefined,
          showLabels: false,
        },
        {
          data: [
            { x0: 2010, x: 2011, y: 3 },
            { x0: 2011, x: 2012, y: 5 },
          ],
          selectFunc: () => {},
        }
      )
      same(
        I.MathMarkdown,
        {
          children: null,
          displayMode: false,
          output: 'htmlAndMathml',
          leqno: false,
          fleqn: false,
          throwOnError: true,
          errorColor: '#cc0000',
          minRuleThickness: 0,
          colorIsTextColor: false,
          strict: 'warn',
          trust: false,
          enforceOutput: false,
          breakLine: false,
        },
        { children: 'A $x^2$ and $$y$$' }
      )
    })

    test('T-417 c1 @P0 row 18 Q-097: MathMarkdown renders KaTeX only, **x** stays literal', async () => {
      const view = await mount(
        <I.MathMarkdown>A **x** and $x^2$</I.MathMarkdown>
      )
      const span = view.container.firstElementChild
      expect(span.tagName).toBe('SPAN')
      expect(span.textContent.startsWith('A **x** and ')).toBe(true)
      expect(span.querySelector('strong, b, em')).toBeNull()
      expect(span.querySelectorAll('.katex')).toHaveLength(1)
      expect(span.querySelector('.katex-mathml math')).not.toBeNull()
    })
  })

  describe.each(UNITS.map((u) => [u.name, u]))(
    'T-417 c2 @P0 %s interactions',
    (name, unit) => {
      test(`T-417 c2 @P0 ${name}: click, dblclick, hover 300 ms, focus, Enter, Space, Esc, ArrowDown on every node equal the package reference (${unit.du})`, async () => {
        const result = await censusOf(name)
        const ref = reference.read(name)
        for (const [state, s] of Object.entries(result.states)) {
          const covered = [
            ...s.interactions.quiet,
            ...Object.keys(s.interactions.active),
          ].sort()
          expect([state, covered]).toEqual([state, [...s.nodes].sort()])
        }
        expect(interactionPart(result.states)).toEqual(
          interactionPart(ref.states)
        )
      })
    }
  )

  describe('T-417 c3 @P0 package reference', () => {
    test('T-417 c3 @P0 every unit has a reference taken from the installed package; no other reference file exists', () => {
      expect(reference.list()).toEqual([...COMPONENT_NAMES].sort())
      for (const name of COMPONENT_NAMES) {
        const ref = reference.read(name)
        expect(ref.impl).toBe('design')
        expect(ref.package).toMatchObject({
          name: '@oacore/design',
          version: '5.0.74',
          lockVersion: '5.0.74',
          integrity:
            'sha512-kwYolSk+PrJtJzSkhyUz/YGJKDbPcf6UpALedXnhWhNeJL/xB8PDvgGjHYq+xOZi2V7SIB9h0tueAAgR6IagrQ==',
        })
        expect(ref.name).toBe(name)
      }
    })

    test.each(UNITS.map((u) => [u.name]))(
      'T-417 c3 @P0 %s: a second census in a fresh module registry equals the first and the package reference',
      async (name) => {
        const first = await censusOf(name)
        const second = await computeCensus(name)
        expect(second).toEqual(first)
        const ref = reference.read(name)
        expect({ states: second.states, overlay: second.overlay }).toEqual({
          states: ref.states,
          overlay: ref.overlay,
        })
      }
    )
  })

  describe.each(UNITS.filter((u) => u.overlay).map((u) => [u.overlay.kind, u]))(
    'T-417 c4 @P0 overlay %s',
    (kind, unit) => {
      test(`T-417 c4 @P0 ${kind} open (${unit.name}): window blur, scroll by 100 px, resize by +1 and -1 px give the DOM mutations, focus and network of the package reference`, async () => {
        const result = await censusOf(unit.name)
        const ref = reference.read(unit.name)
        expect(Object.keys(result.overlay)).toEqual([
          'kind',
          'state',
          'open',
          'openDom',
          ...census.WINDOW_EVENTS,
        ])
        expect(result.overlay).toEqual(ref.overlay)
      })
    }
  )

  test('T-417 c4 @P0 the overlay census covers modal, select, popover and dropdown', () => {
    expect(
      UNITS.filter((u) => u.overlay)
        .map((u) => u.overlay.kind)
        .sort()
    ).toEqual(['dropdown', 'modal', 'popover', 'select'])
  })
})

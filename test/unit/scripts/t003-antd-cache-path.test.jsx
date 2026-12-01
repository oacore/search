// T-003 c5 (41 A; 7.0 record §10 item 4): the cssinjs runtime injects no
// <style> for an antd style that the app CSS carries. pages/_document names the
// extracted styles in its SSR cache-path rule
// (styles/antd-extract/cache-path.js); cssinjs reads that rule's computed
// `content` once (util/cacheMapUtil prepare) and takes a listed path with no
// <style> of its own as a style of the CSS file. The css-var token sheets
// (custom properties only) are injected either way, as the theme's is today.
// Here the paths come from a server render of the same providers in this
// environment (the extract of scripts/antd-extract.mjs, which runs with
// NODE_ENV=production, has the production hash class). c5 also: the SSR
// block leaves out the css-var sheets whose keys the extract lists
// (extract-cssvar.json), and antd/lib (the extract) and antd/es (the app)
// register the same cache keys. Oracle: the counts of antd <style> elements
// and the expected strings are written out per case.
import React from 'react'
import { renderToString } from 'react-dom/server'
import { render, cleanup } from '@testing-library/react'
import { StyleProvider, createCache, extractStyle } from '@ant-design/cssinjs'
import { reset } from '@ant-design/cssinjs/lib/util/cacheMapUtil'
import ConfigProvider from 'antd/es/config-provider'
import Button from 'antd/es/button'

import searchTheme, { searchWave } from '../../../styles/antd-theme'
import withExtractedPaths, {
  cssVarStyles,
} from '../../../styles/antd-extract/cache-path'

const { flatten } = require('../../../scripts/antd-flatten.cjs')

const tree = (cache) => (
  <StyleProvider cache={cache} layer>
    <ConfigProvider theme={searchTheme} wave={searchWave}>
      <Button>x</Button>
    </ConfigProvider>
  </StyleProvider>
)

// antd's <style> elements other than the css-var token sheets (the theme's
// `.css-var-search{--ant-*}` and a component's `.css-var-search.ant-btn{...}`:
// custom properties only, which cssinjs 2.1.2 useCSSVarRegister injects without
// looking at the cache paths), as their first 60 characters
const componentStyles = () =>
  [...document.querySelectorAll('style[data-css-hash]')]
    .map((s) => s.textContent.trim().slice(0, 60))
    .filter((text) => !/^\.css-var-search(\.[\w-]+)?\{--ant-/.test(text))

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  reset(undefined, true)
})

describe('T-003 @P0 antd styles from the CSS file', () => {
  test('T-003 c5 @P0 the SSR cache-path rule with the extracted paths: the runtime injects no component style; without them it injects them; with no extracted path the block is unchanged', () => {
    const block = '.x{a:1}.data-ant-cssinjs-cache-path{content:"";}'
    expect(withExtractedPaths(block, {})).toBe(block)
    expect(withExtractedPaths(block, { 'p|q': 'h1' })).toBe(
      '.x{a:1}.data-ant-cssinjs-cache-path{content:"p|q:h1";}'
    )
    expect(
      withExtractedPaths('.data-ant-cssinjs-cache-path{content:"a:1";}', {
        'a': '2',
        'b|c': '3',
      })
    ).toBe('.data-ant-cssinjs-cache-path{content:"a:1;b|c:3";}')
    expect(withExtractedPaths('.x{a:1}', { p: 'h' })).toBe(
      '.x{a:1}.data-ant-cssinjs-cache-path{content:"p:h";}'
    )

    // the paths a server render of the providers and a Button registers
    const server = createCache()
    renderToString(tree(server))
    const { paths } = flatten(extractStyle(server, { plain: true }))
    expect(Object.keys(paths).length).toBeGreaterThanOrEqual(3)

    // with them in the SSR block's rule (the CSS file carries the styles)
    const ssr = document.createElement('style')
    ssr.setAttribute('data-antd-ssr', '')
    ssr.textContent = withExtractedPaths(
      '.data-ant-cssinjs-cache-path{content:"";}',
      paths
    )
    document.head.appendChild(ssr)
    reset(undefined, true)
    render(tree(createCache()))
    expect(componentStyles()).toEqual([])
    cleanup()

    // without them (today's block): the runtime injects the Button's styles
    ssr.textContent = '.data-ant-cssinjs-cache-path{content:"";}'
    reset(undefined, true)
    render(tree(createCache()))
    expect(componentStyles().length).toBeGreaterThanOrEqual(3)
  })

  test('T-003 c5 @P0 the SSR block without the extracted css-var sheets: all of them with no key, none of the listed ones; antd/lib and antd/es register the same cache keys', () => {
    const rendered = () => {
      const cache = createCache()
      renderToString(tree(cache))
      return cache
    }
    const keysOf = (cache) => [...cache.cache.keys()].sort()
    const full = extractStyle(rendered(), { plain: true, types: ['cssVar'] })
    expect(full).toMatch(/\.css-var-search\.ant-btn\{--ant-/)
    expect(cssVarStyles(rendered(), [])).toBe(full)
    const cssVars = keysOf(rendered()).filter((k) => k.startsWith('cssVar%'))
    expect(cssVars.length).toBeGreaterThanOrEqual(1)
    const without = cssVarStyles(rendered(), cssVars)
    expect(without).not.toMatch(/--ant-/)
    expect(without).toBe('.data-ant-cssinjs-cache-path{content:"";}')
    // a listed key the page did not render changes nothing
    expect(cssVarStyles(rendered(), ['cssVar%none'])).toBe(full)

    // the extract renders antd/lib, the app antd/es: one key set
    const LibConfig = require('antd/lib/config-provider').default
    const LibButton = require('antd/lib/button').default
    const lib = createCache()
    renderToString(
      <StyleProvider cache={lib} layer>
        <LibConfig theme={searchTheme} wave={searchWave}>
          <LibButton>x</LibButton>
        </LibConfig>
      </StyleProvider>
    )
    expect(keysOf(lib)).toEqual(keysOf(rendered()))
  })
})

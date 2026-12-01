import React from 'react'
import Document, { Html, Head, Main, NextScript } from 'next/document'
import { StyleProvider } from '@ant-design/cssinjs'

import withExtractedPaths, {
  cssVarStyles,
} from '../styles/antd-extract/cache-path'
import { keepStyles, requestCache } from '../styles/antd-extract/server-cache'

class SearchDocument extends Document {
  // CS-AN-1 part 2: antd styles rendered on the server go into the head, as
  // <style data-antd-ssr>. The styles of the antd units ship in the app CSS
  // (styles/global/antd/extract.css), so the block holds only the component
  // css-var sheets that the CSS file does not carry. The providers' own
  // sheets (the theme's `.css-var-search` tokens, about 11 KB, and the icon
  // reset, about 0.7 KB) are left out: they would take pages over their T-611
  // size budget (OD-49); the client adds those two at hydration. The styles
  // that the app CSS carries are named in the block's cache-path rule, so the
  // client injects none of them, and their css-var sheets are left out of
  // the block (the CSS file has them). Each request's cache starts with the
  // component styles of earlier requests (styles/antd-extract/server-cache),
  // so antd builds a component's styles once per server.
  static async getInitialProps(ctx?: any) {
    const cache = requestCache()
    const { renderPage } = ctx
    ctx.renderPage = () =>
      renderPage({
        enhanceApp: (App?: any) =>
          function EnhancedApp(props?: any) {
            return (
              <StyleProvider cache={cache} layer>
                <App {...props} />
              </StyleProvider>
            )
          },
      })
    const initial = await Document.getInitialProps(ctx)
    keepStyles(cache)
    return {
      ...initial,
      styles: (
        <>
          {initial.styles}
          <style
            data-antd-ssr
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{
              __html: withExtractedPaths(cssVarStyles(cache)),
            }}
          />
        </>
      ),
    }
  }

  render() {
    const { nonce } = this.props
    return (
      <Html>
        <Head nonce={nonce} />
        <body>
          <Main />
          <NextScript nonce={nonce} />
        </body>
      </Html>
    )
  }
}

export default SearchDocument

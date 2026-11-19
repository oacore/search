import React from 'react'
import Document, { Html, Head, Main, NextScript } from 'next/document'
import { StyleProvider, createCache } from '@ant-design/cssinjs'

import withExtractedPaths, {
  cssVarStyles,
} from '../styles/antd-extract/cache-path'

class SearchDocument extends Document {
  // CS-AN-1 part 2: antd styles rendered on the server go into the head, as
  // <style data-antd-ssr>. Only the component CSS variables are inlined for
  // now: no unit is replaced yet, so no element uses antd's styles, and the
  // providers' own sheets (the theme's `.css-var-search` tokens, about 11 KB,
  // and the icon reset, about 0.7 KB) would take pages over their T-611 size
  // budget (OD-49). The client adds those two at hydration. The styles that
  // the app CSS carries (styles/global/antd/extract.css) are named in the
  // block's cache-path rule, so the client injects none of them, and their
  // css-var sheets are left out of the block (the CSS file has them).
  static async getInitialProps(ctx?: any) {
    const cache = createCache()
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

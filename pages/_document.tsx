import React from 'react'
import Document, { Html, Head, Main, NextScript } from 'next/document'
import { StyleProvider, createCache, extractStyle } from '@ant-design/cssinjs'

class SearchDocument extends Document {
  // CS-AN-1 part 2: antd styles rendered on the server go into the head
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
            dangerouslySetInnerHTML={{ __html: extractStyle(cache, true) }}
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

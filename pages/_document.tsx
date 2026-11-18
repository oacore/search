import React from 'react'
import Document, { Html, Head, Main, NextScript } from 'next/document'

class SearchDocument extends Document {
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

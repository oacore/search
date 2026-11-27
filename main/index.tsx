import React from 'react'
// The cookie consent bar is core-ui's SiteCookiesPopup (@oacore/core-ui/site),
// shared with the about site: "Learn more" goes to /cookies on the about site
// (plain `a`; search has no /cookies page). It renders nothing on the server
// and shows after hydration while essential_cookies_allowed is unset (Q-051).
import { SiteCookiesPopup } from '@oacore/core-ui/site'

import Head from './head'
import styles from './cookies.module.css'

import { DesignProvider } from 'components/layout/design-provider'
import Layout from 'modules/layout'
import { useInitStore, StoreProvider } from 'store'
import useAnalytics from 'hooks/use-analytics'

const Main = ({ children, initialState, loading, isSearchPage }: any) => {
  const store = useInitStore(initialState)

  useAnalytics()

  return (
    <StoreProvider store={store}>
      <DesignProvider>
        <Head />
        <Layout isSearchPage={isSearchPage} loading={loading}>
          {children}
        </Layout>
        <SiteCookiesPopup className={styles['cookies-popup']} />
      </DesignProvider>
    </StoreProvider>
  )
}

export default Main

import React from 'react'
// The footer is core-ui's Footer (@oacore/core-ui/site), shared with the
// about site
import { Footer } from '@oacore/core-ui/site'

import Container from './container'
import AppBar from './app-bar'
// import MaintenanceBanner from './maintenance-banner'
import styles from './styles.module.css'

import LoadingBar from 'components/common/loading-bar'

// The header always casts its shadow, on the search pages too (as on the
// site before core-ui: its search-page `flat` class lost to a later rule)
const Layout = ({ children, loading }: any) => (
  <Container>
    {loading && <LoadingBar fixed />}
    <AppBar />
    {/* TODO temp baner when we are doing some maintenance */}
    {/* <div className={styles.stickyTop}> */}
    {/*  <AppBar /> */}
    {/*  <MaintenanceBanner /> */}
    {/* </div> */}
    <main className={styles.main}>{children}</main>
    <Footer />
  </Container>
)

export default Layout

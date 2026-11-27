import React from 'react'
// The footer is core-ui's Footer (@oacore/core-ui/site), shared with the
// about site
import { Footer } from '@oacore/core-ui/site'

import Container from './container'
import AppBar from './app-bar'
// import MaintenanceBanner from './maintenance-banner'
import styles from './styles.module.css'

import LoadingBar from 'components/common/loading-bar'

const Layout = ({ children, loading, isSearchPage }: any) => (
  <Container>
    {loading && <LoadingBar fixed />}
    <AppBar elevated={!isSearchPage} />
    {/* TODO temp baner when we are doing some maintenance */}
    {/* <div className={styles.stickyTop}> */}
    {/*  <AppBar elevated={!isSearchPage} /> */}
    {/*  <MaintenanceBanner /> */}
    {/* </div> */}
    <main className={styles.main}>{children}</main>
    <Footer />
  </Container>
)

export default Layout

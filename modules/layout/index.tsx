import React from 'react'

import Container from './container'
import AppBar from './app-bar'
// import MaintenanceBanner from './maintenance-banner'
import styles from './styles.module.css'

import LoadingBar from 'components/common/loading-bar'
import Footer from 'components/layout/footer'

const Layout = ({ children, loading, isSearchPage }: any) => (
  <Container>
    {loading && <LoadingBar fixed />}
    <AppBar className={isSearchPage ? styles.header : null} />
    {/* TODO temp baner when we are doing some maintenance */}
    {/* <div className={styles.stickyTop}> */}
    {/*  <AppBar className={isSearchPage ? styles.header : null} /> */}
    {/*  <MaintenanceBanner /> */}
    {/* </div> */}
    <main className={styles.main}>{children}</main>
    <Footer />
  </Container>
)

export default Layout

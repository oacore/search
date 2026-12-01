import { useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import ReactGA from 'react-ga4'
// The consent cookie is read through core-ui's cookie hooks
// (@oacore/core-ui/site), the ones its SiteCookiesPopup writes with; shared
// with the about site
import { useCookie } from '@oacore/core-ui/site'

const useAnalytics = () => {
  // false on the server and in the hydration render, the cookie's value
  // right after; true as soon as the visitor agrees in the popup
  const analyticsAllowed = useCookie('analytics_cookies_allowed')
  const initialised = useRef(false)

  const router = useRouter()
  const reportPageview = useCallback(
    (url: any, title?: any, type: any = 'search') => {
      ReactGA.send({
        hitType: type,
        page: url,
        title: `Search | ${window.location.search.substring(1)}`,
      })
    },
    []
  )

  // Google Analytics starts once, when consent is (or becomes) given
  useEffect(() => {
    if (!analyticsAllowed || initialised.current) return
    initialised.current = true

    if (process.env.NODE_ENV === 'production') {
      // Initialise production Google Analytics
      // console.log(process.env.GA_TRACKING_CODE)
      console.log('GA')

      ReactGA.initialize(process.env.GA_TRACKING_CODE!)
    } else {
      window.ga = (...args: any[]) =>
        // We want to have logging in the development environment
        // eslint-disable-next-line no-console
        console.log(`ga(${JSON.stringify(args).slice(1, -1)})`)
    }
  }, [analyticsAllowed])

  useEffect(() => {
    // Reporting first page view manually because the event doesn't fire
    reportPageview(router.asPath)

    // This clean-up is quite tricky
    return () => {
      window.ga = null
    }
  }, [])

  useEffect(() => {
    router.events.on('routeChangeComplete', reportPageview)

    return () => {
      router.events.off('routeChangeComplete', reportPageview)
    }
  }, [])
}

export default useAnalytics

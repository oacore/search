// DU-17 Cookies, ported from @oacore/design src/elements/cookies/cookies.jsx
// (bbc35a0; no vendor/CHANGES.md row). The popup shows while
// essential_cookies_allowed is absent or false, only where window exists and
// not on /cookies (60 §6 row 7, Q-070, Q-051); its visibility is read once
import React, { useCallback, useState, useEffect } from 'react'

import CookiesPopup from './popup'
import { useCookie, useCookieHandler, useCookieItems } from './use-cookies'

const Cookies = () => {
  const cookieHandler = useCookieHandler()

  const [visibleCookiePopup, setVisibleCookiePopup] = useState(
    !useCookie('essential_cookies_allowed')
  )

  const cookieItems = useCookieItems()
  const cookieItemNames = cookieItems.map(({ name }) => name)

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.location.pathname === '/cookies'
    )
      setVisibleCookiePopup(false)
  }, [])

  const onAcceptCookies = useCallback((e: any) => {
    setVisibleCookiePopup(false)
    cookieHandler(e)
  }, [])

  return (
    visibleCookiePopup &&
    typeof window !== 'undefined' && (
      <CookiesPopup onSubmit={onAcceptCookies} cookieItems={cookieItemNames} />
    )
  )
}
export default Cookies

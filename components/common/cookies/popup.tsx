// DU-17 CookiesPopup, ported from @oacore/design src/elements/cookies/
// popup.jsx (bbc35a0; no vendor/CHANGES.md row). Button and Link are the
// antd units (7.2.DU-03, 7.2.DU-05)
import React from 'react'

import cookiesClassNames from './class-names'

import * as classNames from 'components/common/class-names/namespace'
import Button from 'components/common/button'
import Link from 'components/common/link'

const CookiesPopup = ({ cookieItems, onSubmit, ...formProps }: any) => (
  <div
    className={classNames.use(cookiesClassNames.popup)}
    id="cookies-popup"
    {...formProps}
  >
    <div className={cookiesClassNames.popupBody}>
      <p>We use cookies to improve our website.</p>
      <Link href="/cookies" className={cookiesClassNames.popupLink}>
        Learn more
      </Link>
    </div>
    <div className={cookiesClassNames.popupActions}>
      <Button
        onClick={onSubmit}
        variant="outlined"
        className={cookiesClassNames.popupButton}
        id="essential_cookies_allowed"
      >
        Essential cookies only
      </Button>
      <Button
        onClick={onSubmit}
        variant="contained"
        className={cookiesClassNames.popupButton}
        id={cookieItems}
      >
        I agree
      </Button>
    </div>
  </div>
)

CookiesPopup.displayName = 'CookiesPopup'

export default CookiesPopup

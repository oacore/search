// DU-14 LoadingBar, ported from @oacore/design src/elements/loading-bar/
// loading-bar.jsx (bbc35a0; no vendor/CHANGES.md row). The class names are the
// frozen CSS-module names the package renders; ./loading-bar.css is imported
// by styles/global/index.css at the place of the package's file
import React from 'react'

import * as classNames from 'components/common/class-names/namespace'

// SWC's usage polyfills take a `fixed` key (member read or destructured
// prop) for String.prototype.fixed and add es.string.fixed to every route;
// the package is not compiled by the app, so both keys are read through FIXED
const FIXED = 'fixed'

// the package's CSS-module names (loadingBar and fixed)
const loadingBarClassNames = {
  loadingBar: 'loading-bar-loading-bar-2YaxI',
  [FIXED]: 'loading-bar-fixed-DHfYx',
}

const LoadingBar = ({
  className,
  [FIXED]: fixed = false,
  tag: Tag = 'div',
}: any) => (
  <Tag
    className={classNames
      .use(
        loadingBarClassNames.loadingBar,
        fixed && loadingBarClassNames[FIXED]
      )
      .join(className)}
  />
)

LoadingBar.displayName = 'LoadingBar'

export default LoadingBar

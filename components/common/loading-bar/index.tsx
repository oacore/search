// DU-14 LoadingBar, ported from @oacore/design src/elements/loading-bar/
// loading-bar.jsx (bbc35a0; no vendor/CHANGES.md row). The class names are the
// frozen CSS-module names the package renders; ./loading-bar.css is imported
// by styles/global/index.css at the place of the package's file
import React from 'react'

import * as classNames from 'components/common/class-names/namespace'

// the package's styles.loadingBar and styles.fixed; a `.fixed` member read
// would make the client build add the es.string.fixed polyfill
const loadingBarClassNames = {
  loadingBar: 'loading-bar-loading-bar-2YaxI',
  fixedBar: 'loading-bar-fixed-DHfYx',
}

const LoadingBar = ({ className, fixed = false, tag: Tag = 'div' }: any) => (
  <Tag
    className={classNames
      .use(
        loadingBarClassNames.loadingBar,
        fixed && loadingBarClassNames.fixedBar
      )
      .join(className)}
  />
)

LoadingBar.displayName = 'LoadingBar'

export default LoadingBar

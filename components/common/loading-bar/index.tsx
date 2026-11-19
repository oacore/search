// DU-14 LoadingBar, ported from @oacore/design src/elements/loading-bar/
// loading-bar.jsx (bbc35a0; no vendor/CHANGES.md row). The class names are the
// frozen CSS-module names the package renders; ./loading-bar.css is imported
// by styles/global/index.css at the place of the package's file
import React from 'react'

import * as classNames from 'components/common/class-names/namespace'

const styles = {
  'loading-bar': 'loading-bar-loading-bar-2YaxI',
  'fixed': 'loading-bar-fixed-DHfYx',
  'stretching': 'loading-bar-stretching-IcVvS',
  'loadingBar': 'loading-bar-loading-bar-2YaxI',
}

const LoadingBar = ({ className, fixed = false, tag: Tag = 'div' }: any) => (
  <Tag
    className={classNames
      .use(styles.loadingBar, fixed && styles.fixed)
      .join(className)}
  />
)

LoadingBar.displayName = 'LoadingBar'

export default LoadingBar

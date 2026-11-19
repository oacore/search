// prop-types comes with @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React from 'react'

import appBarClassNames from './class-names'

import * as classNames from 'components/common/class-names/namespace'

// SWC's usage polyfills take a `fixed` key (destructured prop or shorthand
// property) for String.prototype.fixed and add es.string.fixed to every
// route; the package is not compiled by the app, so the key is FIXED
const FIXED = 'fixed'

const AppBar = ({
  children,
  [FIXED]: fixed = false,
  className,
  tag: Tag = 'div',
  ...restProps
}: any) => (
  <Tag
    className={classNames
      .use('container', { [FIXED]: fixed })
      .from(appBarClassNames)
      .join(className)}
    {...restProps}
  >
    {children}
  </Tag>
)
AppBar.displayName = 'AppBar'

AppBar.propTypes = {
  // the package declares no default for fixed in defaultProps
  // eslint-disable-next-line react/require-default-props
  fixed: PropTypes.bool,
}

export default AppBar

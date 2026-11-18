// DU-02 Icon, ported from @oacore/design src/elements/icon/icon.jsx (bbc35a0;
// no vendor/CHANGES.md row). The class name is the frozen CSS-module name the
// package renders; ./icon.css is imported by styles/global/index.css at the
// place of the package's file. prop-types comes with @oacore/design; 7.F
// declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React from 'react'

import config from './config'

import * as classNames from 'components/common/class-names/namespace'

const iconClassNames = {
  icon: 'icon-icon-35iz-',
}

const resolve = (url: any) =>
  config.iconsPublicPath != null && url && url.toString().charAt() === '#'
    ? `${config.iconsPublicPath}${url}`
    : url

/**
 * The component creates an inline SVG image based on
 * `src` and `alt` attributes.
 */
const Icon = ({ src, alt, className, ...restProps }: any) => (
  <svg
    className={classNames.use(iconClassNames.icon).join(className)}
    role="img"
    aria-label={alt}
    width="24"
    height="24"
    {...restProps}
  >
    <use href={resolve(src)} />
  </svg>
)

Icon.displayName = 'Icon'

Icon.propTypes = {
  /**
   * Icon location
   *
   * It can be either an icon reference to a sprite, e.g. `#alert`
   * or full icon path for any other icon.
   */
  src: PropTypes.string.isRequired,
  /**
   * Alternative text for accessibility
   */
  // the package declares no default for alt
  // eslint-disable-next-line react/require-default-props
  alt: PropTypes.string,
}

export default Icon

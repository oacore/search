// DU-13 DataProviderLogo on antd Avatar (7.2.DU-13), restyled to the design:
// @oacore/design src/elements/logo/data-provider.jsx (bbc35a0). The design's
// box (its tag, its class names, styled by the frozen design CSS in
// data-provider.css beside this file) holds antd's Avatar, with antd's own
// prefix. The Avatar root has no box (display: contents) and passes every
// inherited value of the box through, so the box and the image draw as in the
// design. The image is the design's plain <img> (src and alt only), given to
// Avatar as an element: antd's own <img> would drop itself on a load error,
// and antd Image loads every src a second time to test it (rc-image
// isImageValid; logo requests, T-702) and has no place for the icon. Without
// a src the image is the owned Icon (#office-building), as in the design.
// prop-types comes with @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React from 'react'
import Avatar from 'antd/es/avatar/Avatar'

import * as classNames from 'components/common/class-names/namespace'
import Icon from 'components/common/icon'

// the package's CSS-module names (data-provider.css)
const logoClassNames: Record<string, string> = {
  circle: 'data-provider-circle-1YXHk',
  image: 'data-provider-image-2JFrU',
  sm: 'data-provider-sm-6ZNTy',
  md: 'data-provider-md-1r-YM',
  ml: 'data-provider-ml-3ZrV-',
  lg: 'data-provider-lg-1dRNT',
  hidden: 'data-provider-hidden-AS7Ey',
}

// Avatar's root: no box, the box's inherited values (antd sets color, font,
// line-height, list-style, white-space and text-align there). Where display:
// contents is not supported (bb 7, bb 10, ie_mob 10 and 11, which also drop
// antd's :where() rules) the root's class makes it an inline flex box, a flex
// item of the box holding the image as its only item, so it takes the
// image's size and place (the DU-21 fallback rule,
// components/common/progress-spinner/progress-spinner.css). There it may
// shrink as the image does in the design (min-width), and an image wider than
// it overflows both sides, as it overflows the box (justify-content); with
// display: contents neither applies.
const ROOT: React.CSSProperties = {
  display: 'contents',
  minWidth: 0,
  justifyContent: 'center',
  color: 'inherit',
  fontSize: 'inherit',
  fontFamily: 'inherit',
  lineHeight: 'inherit',
  listStyle: 'inherit',
  whiteSpace: 'inherit',
  textAlign: 'inherit',
}
const FALLBACK_CLASS = 'progress-spinner-box'

// antd's rule for an <img> child of the root (display, object-fit) is beaten
// by the design's circle rules; without the circle (useDefault false) the
// image keeps the values it has in the design
const NO_CIRCLE_IMAGE: React.CSSProperties = {
  display: 'inline',
  objectFit: 'fill',
}

const DataProviderLogo = ({
  alt,
  imageSrc,
  size = 'md',
  useDefault = true,
  tag: Tag = 'div',
  className,
}: any) => (
  <Tag
    className={classNames
      .use(logoClassNames[size], {
        [logoClassNames.hidden]: !useDefault,
        [logoClassNames.circle]: useDefault,
      })
      .join(className)}
  >
    <Avatar
      // antd's defaults, explicit (80 §3): a circle, the default size, no
      // text child to scale
      shape="circle"
      size={undefined}
      gap={4}
      className={FALLBACK_CLASS}
      style={ROOT}
      src={
        imageSrc ? (
          // the design's plain <img> (60 §3 DU-13)
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt={alt}
            className={logoClassNames.image}
            style={useDefault ? undefined : NO_CIRCLE_IMAGE}
          />
        ) : undefined
      }
      icon={
        imageSrc ? undefined : (
          <Icon
            src="#office-building"
            className={classNames.use(logoClassNames.image)}
          />
        )
      }
    />
  </Tag>
)

DataProviderLogo.displayName = 'DataProviderLogo'

DataProviderLogo.propTypes = {
  alt: PropTypes.string.isRequired,
  // the package's prop types, which give no defaults
  /* eslint-disable react/require-default-props */
  imageSrc: PropTypes.string,
  size: PropTypes.oneOf(['md', 'sm', 'ml', 'lg']),
  /* Pass true if you want to use default icon */
  useDefault: PropTypes.bool,
  /* eslint-enable react/require-default-props */
}

export default DataProviderLogo

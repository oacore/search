// DU-09 Logo, ported from @oacore/design src/elements/logo/logo.jsx (bbc35a0;
// no vendor/CHANGES.md row). A memo of an anonymous function with no statics,
// as in the lib. Icon is the port; ./logo.css is imported by
// styles/global/index.css at the place of the package's file
import React, { memo } from 'react'

import * as classNames from 'components/common/class-names/namespace'
import Icon from 'components/common/icon'

const logoClassNames = {
  'logo': 'logo-logo-wCAGq',
  'logo-icon': 'logo-logo-icon-1JnTB',
  'logoIcon': 'logo-logo-icon-1JnTB',
}

const Logo = memo(
  ({
    children = 'CORE',
    className,
    src = '#core-symbol',
    alt = 'CORE',
    tag: Tag = 'span',
    ...restProps
  }: any) => (
    <Tag
      className={classNames.use(logoClassNames.logo).join(className)}
      {...restProps}
    >
      <Icon
        src={src}
        alt={alt}
        className={logoClassNames.logoIcon}
        width="18"
        height="24"
      />
      {children}
    </Tag>
  )
)

export default Logo

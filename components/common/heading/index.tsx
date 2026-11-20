// Heading, ported from @oacore/design src/elements/heading.jsx (bbc35a0; no
// vendor/CHANGES.md row) when the package left (7.F, CS-DSN-7). Its
// propTypes (level, display) are left out: React 19 never reads them
import React from 'react'

import * as classNames from 'components/common/class-names/namespace'

const Heading = ({
  children,
  className,
  level,
  display = false,
  tag: Tag = `h${level}`,
  ...restProps
}: any) => (
  <Tag className={classNames.use({ display }, className)} {...restProps}>
    {children}
  </Tag>
)

Heading.displayName = 'Heading'

export default Heading

// DU-07 Form.Addon (7.2.DU-07): the design's own element, @oacore/design
// src/elements/forms/addon.jsx (bbc35a0), a <span> before or after the
// control.
import React, { forwardRef } from 'react'

import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module names (the forms CSS beside this file)
const addonClassNames: any = {
  addon: 'styles-addon-fHX-H',
  prepend: 'styles-prepend-3yZWC',
  append: 'styles-append-2Bs2q',
}

const Addon = forwardRef(
  (
    {
      place = 'append',
      className,
      children,
      tag: Tag = 'span',
      ...restProps
    }: any,
    ref
  ) => (
    <Tag
      ref={ref}
      className={classNames
        .use(addonClassNames.addon, addonClassNames[place])
        .join(className)}
      {...restProps}
    >
      {children}
    </Tag>
  )
)

Addon.displayName = 'Addon'

export default Addon

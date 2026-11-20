// DU-07 Form.Label (7.2.DU-07): the design's own element, @oacore/design
// src/elements/forms/label.jsx (bbc35a0). antd has no counterpart: Form.Item
// draws its label in a grid column, the design draws its floating label after
// the control (the forms CSS beside this file).
import React, { forwardRef } from 'react'

import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module name (the forms CSS beside this file)
const labelClassNames = {
  label: 'styles-label-3Zc32',
}

const Label = forwardRef(
  ({ children, className, htmlFor, ...htmlProps }: any, ref) => (
    <label
      ref={ref as any}
      className={classNames.use(labelClassNames.label).join(className)}
      htmlFor={htmlFor}
      {...htmlProps}
    >
      {children}
    </label>
  )
)

Label.displayName = 'FormLabel'

export default Label

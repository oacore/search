// DU-07 Form.Group (7.2.DU-07): the design's own element, @oacore/design
// src/elements/forms/group.jsx (bbc35a0), a <p> unless the caller sets a tag.
import React, { forwardRef } from 'react'

import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module name (the forms CSS beside this file)
const groupClassNames = {
  group: 'styles-group-NqOA7',
}

const Group = forwardRef(
  ({ children, className, tag: Tag = 'p', ...htmlProps }: any, ref) => (
    <Tag
      ref={ref}
      className={classNames.use(groupClassNames.group).join(className)}
      {...htmlProps}
    >
      {children}
    </Tag>
  )
)

Group.displayName = 'FormGroup'

export default Group

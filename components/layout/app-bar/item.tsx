import React, { forwardRef } from 'react'

import appBarClassNames from './class-names'

import * as classNames from 'components/common/class-names/namespace'

const Item = forwardRef(
  ({ children, className, tag: Tag = 'div', ...restProps }: any, ref) => (
    <Tag
      className={classNames.use('item').from(appBarClassNames).join(className)}
      ref={ref}
      {...restProps}
    >
      {children}
    </Tag>
  )
)

export default Item

import React from 'react'

import appBarClassNames from './class-names'
import Item from './item'

import * as classNames from 'components/common/class-names/namespace'

const Brand = ({ children, className, tag = 'a', ...restProps }: any) => (
  <Item
    className={classNames.use('brand').from(appBarClassNames).join(className)}
    {...restProps}
    tag={tag}
  >
    {children}
  </Item>
)
Brand.displayName = 'Brand'

export default Brand

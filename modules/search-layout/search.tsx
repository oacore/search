import React from 'react'

import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'

const Search: any = ({
  children,
  className,
  tag: Tag = 'div',
  ...restProps
}: any) => (
  <Tag className={classNames.use(styles.container, className)} {...restProps}>
    {children}
  </Tag>
)

export default Search

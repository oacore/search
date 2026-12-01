import React from 'react'

import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'

const Main = ({ children, className, tag: Tag = 'div', ...restProps }: any) => (
  <Tag className={classNames.use(styles.main, className)} {...restProps}>
    {children}
  </Tag>
)

export default Main

import React from 'react'

import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'

const Sidebar = ({ children, className, ...restProps }: any) => (
  <div className={classNames.use(styles.sidebar, className)} {...restProps}>
    {children}
  </div>
)

export default Sidebar

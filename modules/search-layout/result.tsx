import React from 'react'

import styles from './styles.module.css'

import Card from 'components/common/card'
import * as classNames from 'components/common/class-names/namespace'

const Result = ({ children, className, tag = 'div', ...restProps }: any) => (
  <Card
    tag={tag}
    className={classNames.use(styles.result, className)}
    {...restProps}
  >
    {children}
  </Card>
)

export default Result

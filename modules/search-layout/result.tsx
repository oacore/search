import React from 'react'
import { Card } from '@oacore/design'

import styles from './styles.module.css'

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

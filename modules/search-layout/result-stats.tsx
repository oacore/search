import React from 'react'

import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'
import { formatNumber } from 'utils/format-number'

const ResultStats = ({
  className,
  tag: Tag = 'span',
  from,
  to,
  total,
  ...restProps
}: any) => (
  <Tag
    className={classNames.use(styles['result-stats'], className)}
    {...restProps}
  >
    Showing {formatNumber(from)}-{formatNumber(to)} of {formatNumber(total)}
  </Tag>
)
export default ResultStats

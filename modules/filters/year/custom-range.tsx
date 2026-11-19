import React from 'react'

import styles from '../styles.module.css'

import Icon from 'components/common/icon'
import classNames from 'components/common/class-names'

const CustomRange = ({ count }: any) => (
  <li className={classNames.use(styles['custom-range-text'], styles.label)}>
    {count && <Icon src="#check" className={styles['label-text-active']} />}
    <p
      className={classNames.use({
        [styles['label-text-active']]: count,
      })}
    >
      Custom range
    </p>
    <span>{count && count.toLocaleString('en-GB')}</span>
  </li>
)

export default CustomRange

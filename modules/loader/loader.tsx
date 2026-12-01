import React from 'react'

import styles from './loader.module.css'

import classNames from 'components/common/class-names'

// TODO: If we will need to use loader circle component in different
// components - move it to Design library

const Loader = ({ text = '', className = '' }: any) => (
  <div className={classNames.use(styles.loader).join(className)}>
    <p className={styles.text}>{text}</p>
    <div className={styles.circle} />
  </div>
)

export default Loader

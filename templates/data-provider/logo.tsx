import React from 'react'

import defaultLogoSVG from './images/Default.svg'
import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'

const Logo = ({ className }: any) => (
  <div className={classNames.use(styles.repositoryLogo).join(className)}>
    <img src={defaultLogoSVG} alt="Data provider logo" />
  </div>
)

export default Logo

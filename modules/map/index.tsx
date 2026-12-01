import React from 'react'
import dynamic from 'next/dynamic'

import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'

const Map = dynamic(() => import('./map'), {
  ssr: false,
})

const RepositoriesMap = React.memo(
  ({ className, tag: Tag = 'div', ...passProps }: any) => (
    <Tag className={classNames.use(styles.container).join(className)}>
      <Map {...passProps} />
    </Tag>
  )
)

export default RepositoriesMap

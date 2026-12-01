import React from 'react'

import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'
import MetadataList from 'components/common/metadata-list'

const Chip = ({ children, className, variant = 'text', ...htmlProps }: any) => (
  <span
    className={classNames.use(
      styles.chip,
      variant === 'contained' && styles.contained,
      className
    )}
    {...htmlProps}
  >
    {children}
  </span>
)

const Chips = () => (
  <MetadataList className={styles['chips-list']}>
    <MetadataList.Item
      id="publication-type"
      label="Publication type"
      className={styles['chips-item']}
    >
      <Chip variant="contained" style={{ marginRight: '0.5rem' }}>
        Proceedings article
      </Chip>
    </MetadataList.Item>
    <MetadataList.Item id="doi" label="DOI" className={styles['chips-item']}>
      <Chip>10.1145/2910896.2925448</Chip>
    </MetadataList.Item>
  </MetadataList>
)

export default Chips

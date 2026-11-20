import React from 'react'

import styles from './styles.module.css'

import Icon from 'components/common/icon'
import Link from 'components/common/link'
import NextAnchor from 'components/common/next-anchor'
import MetadataList from 'components/common/metadata-list'
import Search from 'modules/search-layout'

const ResultCard = ({
  repoId,
  title,
  homePage,
  country,
  icon = '#office-building',
  ...restProps
}: any) => (
  <Search.Result className={styles['result-card']} {...restProps}>
    <span className={styles['result-heading']}>
      <Icon src={icon} aria-hidden />
      <Link
        linkAs={NextAnchor}
        className={styles['result-title']}
        href={`/data-providers/${repoId}`}
      >
        {title}
      </Link>
    </span>

    <MetadataList className={styles['result-metadata']}>
      <MetadataList.Item id="data-provider-webpage" label="webpage">
        <Link href={homePage} external icon={false}>
          {homePage}
        </Link>
      </MetadataList.Item>
      {country && (
        <MetadataList.Item id="data-provider-country" label="country">
          {country}
        </MetadataList.Item>
      )}
    </MetadataList>
  </Search.Result>
)

export default ResultCard

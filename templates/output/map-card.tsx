import React from 'react'

import styles from './styles.module.css'

import Card from 'components/common/card'
import * as classNames from 'components/common/class-names/namespace'
import Map from 'modules/map'

const MapCard = ({ id, metadata }: any) => (
  <Card id={id} variant="outlined" className={classNames.use(styles.card)}>
    <Map
      className={styles.map}
      locations={[
        {
          name: metadata.name,
          latitude: metadata.location?.latitude,
          longitude: metadata.location?.longitude,
        },
      ]}
      zoom={10}
    />
    <p>
      This paper was published in{' '}
      <a href={metadata.hrefDataProvider} target="_blank" rel="noreferrer">
        <b>{metadata.name}</b>
      </a>
      .
    </p>
  </Card>
)

export default MapCard

import React from 'react'

import styles from './styles.module.css'

import Card from 'components/common/card'
import * as classNames from 'components/common/class-names/namespace'
import Map from 'modules/map'

const isCoordinate = (value?: any) =>
  value != null && value !== '' && Number.isFinite(Number(value))

const MapCard = ({ id, metadata }: any) => {
  const latitude = metadata.location?.latitude
  const longitude = metadata.location?.longitude
  // Providers without a location would crash Leaflet (Invalid LatLng)
  const hasLocation = isCoordinate(latitude) && isCoordinate(longitude)

  return (
    <Card id={id} variant="outlined" className={classNames.use(styles.card)}>
      {hasLocation && (
        <Map
          className={styles.map}
          locations={[{ name: metadata.name, latitude, longitude }]}
          zoom={10}
        />
      )}
      <p>
        This paper was published in{' '}
        <a href={metadata.hrefDataProvider} target="_blank" rel="noreferrer">
          <b>{metadata.name}</b>
        </a>
        .
      </p>
    </Card>
  )
}

export default MapCard

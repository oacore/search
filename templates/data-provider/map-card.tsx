import React from 'react'
import { Card } from '@oacore/design'

import styles from './styles.module.css'

import * as classNames from 'components/common/class-names/namespace'
import Map from 'modules/map'

const MapCard = ({
  children,
  className,
  name,
  latitude,
  longitude,
  ...restProps
}: any) => (
  <Card
    className={classNames.use(styles.card, styles['map-card']).join(className)}
    tag="figure"
    {...restProps}
  >
    <Map className={styles.map} locations={[{ name, latitude, longitude }]} />
    <figcaption className={styles['map-caption']}>{children}</figcaption>
  </Card>
)

export default MapCard

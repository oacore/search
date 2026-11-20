import React from 'react'

import styles from './styles.module.css'
import CardDropdown from './card-dropdown'

import Card from 'components/common/card'

const OtherVersions = ({ outputs, metadata, useOtherVersions }: any) => (
  <Card className={styles.boxes} variant="outlined">
    <Card.Title className={styles['version-title']} tag="h3">
      Available Versions
    </Card.Title>
    {outputs.map((output: any) => (
      <CardDropdown
        {...output}
        dataProviderId={output.dataProvider.id}
        image={output.dataProvider.url}
        title={output.dataProvider.name}
        href={output.display}
        oai={output.identifiers.oai}
        key={output.id}
        useOtherVersions={useOtherVersions}
        worksOai
        outputRedirect
        metadata={metadata}
      />
    ))}
  </Card>
)
export default OtherVersions

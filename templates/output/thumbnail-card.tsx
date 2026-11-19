import React from 'react'
import { Card } from '@oacore/design'
import { Button } from '@oacore/design/lib/elements'

import styles from './thumbnail-card.module.css'
import CardDropdown from './card-dropdown'

import Icon from 'components/common/icon'
import * as classNames from 'components/common/class-names/namespace'

const DISABLED_STATUS = 'disabled'

export const THUMBNAIL_BODY_CLASS = styles.body

const FullTextThumbnail = ({
  data,
  id,
  src,
  alt,
  href,
  doi,
  className,
  // tag: Tag = 'a',
  useOtherVersions,
  providerId,
  metadata,
  ...passProps
}: any) => {
  const downloadPDF = () => {
    const pdfUrl = data.download
    const link = document.createElement('a')
    link.href = pdfUrl
    link.target = '_blank'
    link.rel = 'noopener noreferrer'

    link.addEventListener('click', () => {
      link.remove()
    })

    document.body.appendChild(link)
    link.click()
  }

  return (
    <Card
      id={id}
      className={classNames.use(styles.container).join(className)}
      {...passProps}
    >
      <h2 className={styles.title} id={`${id}-title`}>
        Full text
      </h2>
      {/* TODO TEMP REMOVE */}
      {/* <Tag */}
      {/*  className={styles.image} */}
      {/*  href={href} */}
      {/*  aria-labelledby={`${id}-title`} */}
      {/*  aria-describedby={`${id}-body`} */}
      {/* > */}
      {/*  <img className={styles.image} src={src} alt={alt} /> */}
      {/* </Tag> */}

      {data.fulltextStatus === DISABLED_STATUS && (
        <Card.Title className={styles.disabled} tag="span">
          Full text removed upon author&apos;s request
        </Card.Title>
      )}
      {href && (
        <div>
          <div className={styles['button-container']}>
            <Button variant="contained" href={href} tag="a">
              Open in the Core reader{' '}
              <Icon src="#open-in-new" className={styles.icon} />
            </Button>
          </div>
          <div className={styles['download-container']}>
            <Button
              className={styles.download}
              target="_blank"
              download
              variant="outlined"
              onClick={downloadPDF}
              tag="a"
            >
              Download PDF
            </Button>
          </div>
        </div>
      )}
      {!useOtherVersions && (
        <div className={THUMBNAIL_BODY_CLASS} id={`${id}-body`}>
          <CardDropdown
            image={data.dataProviderLogo}
            activeArticle
            dataProviderId={providerId}
            makeVisible
            doi={doi}
            metadata={metadata}
            {...data}
            useExpandButton={false}
          />
        </div>
      )}
    </Card>
  )
}

FullTextThumbnail.displayName = 'Work.Thumbnail'

export default FullTextThumbnail

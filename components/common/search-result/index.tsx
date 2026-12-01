// DU-16 SearchResult, ported from @oacore/design src/modules/search-result/
// search-result.jsx (bbc35a0; no vendor/CHANGES.md row). The logo hooks stay
// inside dataProviders.map (60 §6 row 10, Q-047, Q-090): one browser GET of
// api.core.ac.uk/data-providers/{id}/logo per provider per card (E22), and a
// mounted card whose provider count changes crashes. MetadataList,
// ExpandableList and MathMarkdown are the ports, Card, DataProviderLogo and
// BaseLink are the antd units (7.2.DU-04, 7.2.DU-13, 7.2.DU-05); Heading and
// LogoGroup are ported with the package's removal (7.F).
import PropTypes from 'prop-types'
import React, { useState, useEffect } from 'react'

import searchResultClassNames from './class-names'

import Card from 'components/common/card'
import * as classNames from 'components/common/class-names/namespace'
import DataProviderLogo from 'components/common/data-provider-logo'
import ExpandableList from 'components/common/expandable-list'
import Heading from 'components/common/heading'
import { BaseLink as Link } from 'components/common/link'
import LogoGroup from 'components/common/logo-group'
import MathMarkdown from 'components/common/math-markdown'
import MetadataList from 'components/common/metadata-list'

const texts = {
  pdfAvailable: 'Get PDF',
  linkAvailable: 'Full text link',
  metadataOnly: 'No full text',
}

const PREFIX = 'work'

const labels = {
  author: 'Author',
  fieldOfStudy: 'Field of study',
  publicationDate: 'Publication date',
  publicationVenue: 'Publication venue',
  dataProviders: 'Data providers',
}

// read through a constant: a `.link` member read makes the client build's
// usage polyfills add String.prototype.link (es.string.link)
const LINK = 'link'

const formatDate = (date: any) => date?.toString()

const typeToVariant = (fullTextLink: string | null | undefined) => {
  let variant
  if (fullTextLink == null) variant = 'missing'
  else if (fullTextLink.includes('core')) variant = 'hosted'
  else variant = 'linked'
  return variant
}

const fullTextStatus = ({ title, fullTextLink }: any = {}) => {
  // A trick to detect if any data exists.
  // Prevents fake 'Full text is missing' when still loading.
  if (title == null && fullTextLink == null) return null
  let status

  if (fullTextLink == null) status = texts.metadataOnly
  else if (fullTextLink.includes('core')) status = texts.pdfAvailable
  else status = texts.linkAvailable

  return status
}

const SearchResult = ({
  renderRedirectLink,
  children,
  id,
  className,
  searchId,
  useLogo = true,
  data: {
    workId,
    title,
    author = [],
    publicationDate,
    publicationVenue,
    fieldOfStudy,
    metadataLink,
    fullTextLink,
    thumbnailUrl,
    dataProviders = [],
    isRecommended = false,
  } = {},
  ...htmlProps
}: any) => {
  const styleRecommended = isRecommended
    ? searchResultClassNames.containerRecommended
    : ''
  const textUpperHeader = (
    <div className={searchResultClassNames.textUpperHeader}>
      Recommended from our members
    </div>
  )

  const idFor = (scope: string) => `${id}-${scope}`

  const getLogoLink = (dataProvider: any) => {
    // the package calls the hooks in a plain function inside .map (Q-090)
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [logoFetched, setLogoFetched] = useState<any>([])

    // eslint-disable-next-line react-hooks/rules-of-hooks
    useEffect(() => {
      async function fetchData() {
        try {
          const link = `https://api.core.ac.uk/data-providers/${dataProvider.id}/logo`
          const response = await fetch(link)

          if (response.ok) {
            setLogoFetched(
              <DataProviderLogo
                key={dataProvider.name}
                imageSrc={link}
                size="sm"
                alt={dataProvider.name}
              />
            )
          }
        } catch (err) {
          // eslint-disable-next-line no-console
          console.log(err)
        }
      }
      fetchData()
    }, [])

    return logoFetched
  }

  return (
    <Card
      id={`${PREFIX}-${id}`}
      className={classNames
        .use(
          searchResultClassNames.container,
          (searchResultClassNames as Record<string, string>)[
            `full-text-${typeToVariant(fullTextLink)}`
          ],
          styleRecommended
        )
        .join(className)}
      itemScope
      itemType="https://schema.org/ScholarlyArticle"
      {...htmlProps}
    >
      {isRecommended ? textUpperHeader : ''}
      <header className={searchResultClassNames.header}>
        <Heading
          level="3"
          className={searchResultClassNames.title}
          itemProp="name"
        >
          {metadataLink ? (
            <Link href={metadataLink}>
              <MathMarkdown>{title}</MathMarkdown>
            </Link>
          ) : (
            title
          )}
        </Heading>
        {useLogo && (
          <LogoGroup>
            {dataProviders.map((dataProvider: any) =>
              getLogoLink(dataProvider)
            )}
          </LogoGroup>
        )}
      </header>

      <MetadataList className={searchResultClassNames.metadataList}>
        <MetadataList.Item id={idFor('author')} label={labels.author}>
          <ExpandableList aria-label={labels.author}>
            {author.map((a: any, index: number) => (
              <ExpandableList.Item
                // eslint-disable-next-line react/no-array-index-key
                key={`${a.name}-${index}`}
                itemProp="author"
                itemScope
                itemType="https://schema.org/Person"
              >
                <a
                  href={
                    renderRedirectLink && searchId
                      ? `/search?q=author:(${a.name})&t=${searchId}-${workId}`
                      : `/search?q=author:(${a.name})`
                  }
                  className={searchResultClassNames[LINK]}
                >
                  <span itemProp="name">{a.name.replace(',', ' ')}</span>
                </a>
              </ExpandableList.Item>
            ))}
          </ExpandableList>
        </MetadataList.Item>

        <MetadataList.Item id={idFor('venue')} label={labels.publicationVenue}>
          {publicationVenue}
        </MetadataList.Item>

        <MetadataList.Item
          id={idFor('publication-date')}
          label={labels.publicationDate}
          itemProp="datePublished"
        >
          {formatDate(publicationDate)}
        </MetadataList.Item>
        <MetadataList.Item
          id={idFor('field')}
          label={labels.fieldOfStudy}
          itemProp="about"
        >
          {fieldOfStudy}
        </MetadataList.Item>
      </MetadataList>

      <figure className={classNames.use(searchResultClassNames.thumbnail)}>
        <Link href={fullTextLink}>
          {/* the package's plain lazy img */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbnailUrl} itemProp="image" alt="" loading="lazy" />
          <span className={searchResultClassNames.thumbnailCaption}>
            {fullTextStatus({ title, fullTextLink })}
          </span>
        </Link>
      </figure>

      <div className={searchResultClassNames.content} itemProp="abstract">
        <MathMarkdown>{children}</MathMarkdown>
      </div>

      <div className={searchResultClassNames.footnote}>
        {dataProviders.map(
          (dataProvider: any) =>
            dataProvider.name && (
              <div
                itemProp="publisher"
                itemScope
                itemType="https://schema.org/Organization"
                key={dataProvider.id}
                className={searchResultClassNames.dataProvider}
              >
                <Link
                  href={
                    renderRedirectLink && searchId
                      ? `/data-providers/${dataProvider.id}?t=${searchId}-${workId}`
                      : `/data-providers/${dataProvider.id}`
                  }
                  className={searchResultClassNames.repositoryLink}
                >
                  <span itemProp="name">{dataProvider.name}</span>
                </Link>
              </div>
            )
        )}
      </div>
    </Card>
  )
}

SearchResult.displayName = 'SearchResult'

SearchResult.propTypes = {
  id: PropTypes.string.isRequired,
  // the package declares no defaults for these props
  /* eslint-disable react/require-default-props */
  searchId: PropTypes.string,
  useLogo: PropTypes.bool,
  renderRedirectLink: PropTypes.bool,
  data: PropTypes.shape({
    workId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    title: PropTypes.string,
    author: PropTypes.arrayOf(
      PropTypes.shape({
        name: PropTypes.string,
      })
    ),
    publicationDate: PropTypes.string,
    publicationVenue: PropTypes.string,
    metadataLink: PropTypes.string,
    fullTextLink: PropTypes.string,
    thumbnailUrl: PropTypes.string,
    dataProvider: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.number,
        name: PropTypes.string,
        downloadUrl: PropTypes.string,
      })
    ),
  }),
  /* eslint-enable react/require-default-props */
}

export default SearchResult

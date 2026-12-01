import React, { useEffect } from 'react'
import { useStore as useStoreApi } from 'zustand'
import { useShallow } from 'zustand/react/shallow'

import styles from './styles.module.css'
import { checkType } from '../../utils/data-providers-transform'

import Icon from 'components/common/icon'
import SearchResult from 'components/common/search-result'
import { observe, useStore } from 'store'
import { formatDate } from 'utils/helpers'
import Loader from 'modules/loader'

const LoadingError = () => (
  <div className={styles.error}>
    <p className={styles['error-text']}>
      Sorry, we are unable to process this request at the moment
    </p>
    <Icon
      src="#emoticon-sad-outline"
      alt="emotion"
      className={styles['error-icon']}
    />
  </div>
)

const selectSimilarWorks = (state?: any) => ({
  similarOutputs: state.similarOutputs,
  isLoading: state.isLoading,
  error: state.error,
})

const SimilarWorks = observe(({ articleId, useOtherVersions }: any) => {
  const { similarWorks } = useStore()
  const { similarOutputs, isLoading, error } = useStoreApi(
    similarWorks,
    useShallow(selectSimilarWorks)
  )
  const params = useOtherVersions && { resultType: 'work' }

  useEffect(() => {
    similarWorks.getState().fetchSimilar(articleId, params)
  }, [])

  return (
    <section>
      <h2>Similar works</h2>
      {isLoading && <Loader text="Loading suggested articles..." />}
      {error && <LoadingError />}
      {similarOutputs &&
        similarOutputs?.map(
          ({
            id,
            title,
            authors,
            abstract,
            publishedDate,
            yearPublished,
            dataProviders,
            links,
          }: any) => {
            const downloadLink = links.find(
              (l: any) => l.type === 'download'
            )?.url
            const readerLink = links.find((l: any) => l.type === 'reader')?.url
            const metadataLink = links.find(
              (l: any) => l.type === 'similar'
            )?.url
            const memberType = checkType(dataProviders?.[0]?.id)

            const checkBillingType = () =>
              memberType?.billing_type === 'supporting' ||
              memberType?.billing_type === 'sustaining'

            // eslint-disable-next-line no-nested-ternary
            const publicationDate = publishedDate
              ? formatDate(new Date(publishedDate))
              : yearPublished != null
                ? String(yearPublished)
                : null

            return (
              <SearchResult
                key={id}
                variant="outlined"
                id={`similar-output-${id}`}
                className={styles.searchResult}
                useLogo={!!checkBillingType()}
                data={{
                  id,
                  title,
                  author: authors,
                  publicationDate: publicationDate || null,
                  // eslint-disable-next-line max-len
                  // thumbnailUrl: `//core.ac.uk/image/${id}/medium`, // TODO debug long loading page
                  thumbnailUrl: '//core.ac.uk/images/document-placeholder.svg',
                  metadataLink,
                  fullTextLink: readerLink || downloadLink,
                  dataProviders,
                }}
              >
                {abstract}
              </SearchResult>
            )
          }
        )}
    </section>
  )
})
export default SimilarWorks

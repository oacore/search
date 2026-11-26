import React, { useEffect, useMemo, useState } from 'react'

import arrowRight from './claim/images/modal/arrowRight.svg'
import DataProviderOutputsSearch from './search'
import ClaimCard from './claim/claim-card'
import MapCard from './map-card'
import styles from './styles.module.css'
import Pagination from './pagination'
import MetaBox from './meta-box'
import { useStore } from '../../store'
import Sort from '../search/sort'
import Results from '../search/results'
import {
  checkDataProvider,
  checkUniversity,
  findDataProvider,
} from '../../utils/data-providers-transform'

import * as classNames from 'components/common/class-names/namespace'
import DataProviderLogo from 'components/common/data-provider-logo'
import Search from 'modules/search-layout'
import useHydrated from 'hooks/use-hydrated'

// TODO: Look for polyfill
const countryName =
  typeof Intl.DisplayNames != 'undefined'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : { of: (v?: any) => v }

const regionDisplayName = (code?: any) => {
  if (code == null || typeof code !== 'string') return ''
  const normalized = code.trim().toUpperCase()
  if (!normalized) return ''
  try {
    return countryName.of(normalized)
  } catch {
    return normalized
  }
}

// The server's ICU and the browser's can name a region differently (Q-093), so
// the render that hydrates the caption prints the name the server printed, read
// from its HTML, and the browser's name after mount. A component of its own: a
// render of the template fetches again in ClaimCard (Q-027).
const RegionName = ({ provider, code }: any) => {
  const hydrated = useHydrated()
  const [serverName] = useState(() => {
    if (hydrated || typeof document === 'undefined') return null
    const prefix = `${provider} is based in `
    const caption = document.querySelector('figcaption')?.textContent
    return caption?.startsWith(prefix) ? caption.slice(prefix.length) : null
  })

  return !hydrated && serverName !== null ? serverName : regionDisplayName(code)
}

const DataProviderTemplate = ({
  data,
  onSearch,
  className,
  ...restProps
}: any) => {
  const { outputs } = data
  // read, not subscribed: this template is no observer (a render of it
  // fetches again in ClaimCard, Q-027)
  const { search: searchStore } = useStore()
  const search = searchStore.getState()
  const [isDataProviderHasAccounts, setIsDataProviderHasAccounts] =
    useState(false)

  const contactData = {
    name: data.name,
    email: data.email,
  }

  useEffect(() => {
    search.setSortOptions(data.sort)
    search.setWorks(data.results)
    search.setQuery(data.query)
  }, [data.sort, data.results, data.query])

  // the options of the Sort menu, from the sort the page was rendered with
  // (the template does not subscribe to the store, so the menu cannot read
  // the store's copy on the first render)
  const activeSort = outputs?.sort === 'relevance' ? 'relevance' : 'recent'
  const sortOptions = useMemo(
    () =>
      ['recent', 'relevance'].map((value) => ({
        value,
        checked: value === activeSort,
      })),
    [activeSort]
  )

  const onHandleChangeSortOptions = (option?: any) => {
    search.setActiveSortOptionData(option, `/data-providers/${data.id}`)
  }

  const renderName = () => {
    const universityName = checkUniversity(data.id)
    return universityName ?? ''
  }

  const checkProvider = checkDataProvider(data.id)

  const dataSourcesWithNames = Array.isArray(checkProvider?.repo_id)
    ? checkProvider.repo_id
        .map((item: any) => ({ item, linked: findDataProvider(item) }))
        .filter(({ linked }: any) => Boolean(linked?.name))
    : []

  const truncate = (str?: any, maxLength?: any) => {
    if (str.length <= maxLength) return str
    return `${str.substring(0, maxLength)}...`
  }

  return (
    <Search
      className={classNames.use(styles.layout).join(className)}
      {...restProps}
    >
      <Search.Main>
        <header className={styles.header}>
          <DataProviderLogo alt={data.name} imageSrc={data.logo} size="lg" />
          <div className={styles.headerInfo}>
            <h1 className={styles['header-info-title']}>{renderName()}</h1>
            <span className={styles['sub-header-info']}>{data.name}</span>
            <h5
              className={classNames.use(styles['header-info-caption'], {
                [styles.headerInfoCaptionColor]: !isDataProviderHasAccounts,
              })}
            >
              <a
                href="https://core.ac.uk/membership"
                target="_blank"
                rel="noreferrer"
                className={classNames.use(styles.headerInfoCaptionLink, {
                  [styles.headerInfoCaptionLinkColor]:
                    !isDataProviderHasAccounts,
                })}
              >
                {isDataProviderHasAccounts && data.billingType !== null
                  ? `${data.billingType} member`
                  : `Not a member yet`}
              </a>
            </h5>
          </div>
        </header>
        <DataProviderOutputsSearch
          initQuery={data.outputs.query}
          onQueryChanged={onSearch}
          className={styles.search}
          placeholder={`Search over ${data.outputs.total} research outputs in ${data.name}`}
        />
        {/* <FiltersBar */}
        {/*  query={data.query} */}
        {/*  sortType={data.sort} */}
        {/*  styleProp */}
        {/*  pathName={`/data-providers/${data.id}`} */}
        {/* /> */}
        <div className={styles['sort-wrapper']}>
          <span className={styles['search-total']}>
            {data.outputs.totalHits} research outputs found
          </span>
          <Sort
            options={sortOptions}
            onClick={onHandleChangeSortOptions}
            className={styles.sort}
          />
        </div>
        <Results works={outputs?.results || []} />
        {outputs.data && outputs.data.length === 0 && outputs.error == null && (
          <div className={styles['no-results-found']}>
            This data provider has not articles yet.
          </div>
        )}
        {outputs.error != null && (
          <div className={styles['no-results-found']}>
            An error occured. Try to reload the page in a bit or contact us.
          </div>
        )}
        <Pagination total={data.outputs.totalHits} />
      </Search.Main>

      <Search.Sidebar tag="aside">
        {dataSourcesWithNames.length > 0 ? (
          <div>
            <h3 className={styles['data-sources']}>Data sources:</h3>
            <div className={styles['sources-wrapper']}>
              {dataSourcesWithNames.map(({ item, linked }: any) => (
                <a
                  key={item}
                  href={`/data-providers/${item}`}
                  className={classNames.use(styles['source-item'], {
                    [styles['active-item']]: +data.id === +item,
                  })}
                >
                  {+data.id === +item && (
                    <img src={arrowRight} alt="arrowRight" />
                  )}
                  <span title={linked.name} className={styles['source-title']}>
                    {truncate(linked.name, 40)}
                  </span>
                </a>
              ))}
            </div>
          </div>
        ) : (
          <></>
        )}
        {data?.metadata && (
          <MetaBox
            countMetadata={data.metadata.countMetadata}
            countFullText={
              data.metadata.countFullText ?? data.metadata.countFulltext
            }
          />
        )}
        <MapCard
          name={data.name}
          latitude={data.location?.latitude}
          longitude={data.location?.longitude}
        >
          {data.name}
          {data.location?.countryCode?.trim() ? (
            <>
              {' is based in '}
              <RegionName
                provider={data.name}
                code={data.location.countryCode}
              />
            </>
          ) : (
            ' '
          )}
        </MapCard>
        <ClaimCard
          nameDataProvider={data.name}
          dataProviderType={data.billingType}
          id={data.id}
          className={styles.card}
          contactData={contactData}
          setIsDataProviderHasAccounts={setIsDataProviderHasAccounts}
          isDataProviderHasAccounts={isDataProviderHasAccounts}
        />
      </Search.Sidebar>
    </Search>
  )
}

export default DataProviderTemplate

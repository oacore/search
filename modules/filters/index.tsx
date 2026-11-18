import React, { useEffect } from 'react'
import { Button } from '@oacore/design/lib/elements'
import { useStore as useStoreApi } from 'zustand'
import { useShallow } from 'zustand/react/shallow'

import styles from './styles.module.css'
import FilterBarItem from './bar-item'
import LoadingBlock from './loading-block'

import * as classNames from 'components/common/class-names/namespace'
import { observe, useStore } from 'store'

// the fields the bar renders (an observer read these)
const selectBar = (state?: any) => ({
  isLoading: state.isLoading,
  initialData: state.initialData,
  data: state.data,
  isVisibleClearButton: state.isVisibleClearButton,
})

const FiltersBar = observe(
  ({ className, query: initialQuery, sortType, styleProp }: any) => {
    const [visibleFiltersBar, setVisibleFiltersBar] = React.useState(false)
    const [query, setQuery] = React.useState(initialQuery)
    const { filters: filtersStore } = useStore()
    const filters = {
      ...filtersStore.getState(),
      ...useStoreApi(filtersStore, useShallow(selectBar)),
    }

    useEffect(() => {
      if (!initialQuery?.includes(query)) {
        setQuery(initialQuery)
        filters.routeChanged()
      }

      filters.fetchFilters(initialQuery, sortType)
    }, [initialQuery])

    const onHandleClickClear = () => {
      filters.reset(query)
    }

    const onToggleFiltersBar = () => {
      setVisibleFiltersBar(!visibleFiltersBar)
    }
    return (
      <div
        className={classNames.use(styles.container, {
          [styles['search-container']]: styleProp,
        })}
      >
        <Button
          type="button"
          className={classNames.use(styles.button, styles['toggle-button'])}
          onClick={onToggleFiltersBar}
        >
          Filters
        </Button>
        <ul
          className={classNames
            .use(styles.bar, {
              [styles['search-bar']]: styleProp,
              [styles.expanded]: visibleFiltersBar,
            })
            .join(className)}
        >
          {filters.isLoading &&
          Object.keys(filters.initialData).length === 0 ? (
            <LoadingBlock />
          ) : (
            <>
              {filters.data.map((filter: any) => (
                <FilterBarItem key={filter.value} filter={filter} />
              ))}
              {filters.isVisibleClearButton && (
                <Button
                  type="button"
                  variant="text"
                  onClick={onHandleClickClear}
                  className={classNames.use(
                    styles['clear-button'],
                    styles.button
                  )}
                >
                  Clear all filters
                </Button>
              )}
            </>
          )}
        </ul>
      </div>
    )
  }
)

export default FiltersBar

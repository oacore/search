// DU-09 search bar and useSearchBar, ported from @oacore/design
// src/modules/header/search-bar.jsx (bbc35a0; no vendor/CHANGES.md row). Kept
// as in the lib: searchBarProps spread after the computed changeOnBlur (60 §6
// row 1, Q-084), useOutsideClick called only while isHidden (row 3, Q-047),
// the throttled suggestions (throttle-debounce 3, held: 02 §3-§4) and the
// displayName of SearchBarOrEmpty only. useDesignContext is the DU-10 port, so
// the app's DesignProvider and this hook share one context (60 §8 trap 9).
import React, { useEffect, useState, useCallback, useRef } from 'react'
// throttle-debounce 3 comes with @oacore/design and is held (DV8); 7.F
// declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import { throttle } from 'throttle-debounce'

import headerClassNames from './class-names'
import { HEADER_ACTIONS } from './context'
import useOutsideClick from './hooks/use-outside-click'
import useWindowSize from './hooks/use-window-size'

import AppBar from 'components/layout/app-bar'
import * as classNames from 'components/common/class-names/namespace'
import Icon from 'components/common/icon'
import Select from 'components/common/select'
import { useDesignContext } from 'components/layout/design-provider'
import Button from 'components/common/button'

export const useSearchBar = (config?: any, { isHidden = true } = {}) => {
  const [
    {
      header: { searchBar },
    },
    dispatch,
  ] = useDesignContext({ skipUninitializedWarning: true })

  // track whether search bar is configured or not
  // we cannot use simple Boolean(searchBar) because
  // when DISABLE_SEARCH_BAR action is called it take some time to propagate
  // back here, i.e. useEffect warning message may be shown incorrectly
  const isConfigured = useRef(Boolean(searchBar))

  useEffect(() => {
    const isConfig = Boolean(config)
    if (isConfig) {
      if (isConfigured.current && process.env.NODE_ENV === 'development') {
        console.warn(
          'Search bar is already configured.' +
            " It's recommended to use `useSearchBar` once per page." +
            ' Otherwise it may lead to undesired behaviour'
        )
      }

      dispatch({
        type: HEADER_ACTIONS.CONFIGURE_SEARCH_BAR,
        payload: {
          ...config,
          isHidden,
        },
      })
      isConfigured.current = true
    }
    return () => {
      if (isConfig) {
        isConfigured.current = false
        dispatch({ type: HEADER_ACTIONS.DISABLE_SEARCH_BAR })
      }
    }
  }, [])

  useEffect(() => {
    const isConfig = Boolean(config)
    if (isConfig && isConfigured.current && searchBar?.isHidden !== isHidden) {
      dispatch({
        type: HEADER_ACTIONS.CONFIGURE_SEARCH_BAR,
        payload: { isHidden },
      })
    }
  }, [isHidden])

  return searchBar
}

const SearchBar = () => {
  // At this moment we are sure search bar is enabled and configured
  const {
    initQuery,
    getSuggestions,
    onQueryChanged,
    suggestionsDelay = 500,
    isHidden: propsIsHidden,
    useAdvancedSearch,
    changeOnBlur,
    searchBarProps: { selectClassName, ...restSearchBarProps } = {},
    appBarItemProps: { appBarItemClassName, ...restAppBarItemProps } = {},
  } = useSearchBar()

  const { width } = useWindowSize()
  const [suggestions, setSuggestions] = useState([])
  const [value, setValue] = useState(initQuery || '')
  const [isHiddenSearchBar, setIsHiddenSearchBar] = useState(propsIsHidden)

  const searchInputRef = useRef()

  const suggest = useCallback(
    throttle(suggestionsDelay, false, (searchTerm) => {
      if (getSuggestions) setSuggestions(getSuggestions(searchTerm))
    }),
    [getSuggestions, suggestionsDelay]
  )
  const handleOnChange = (data) => {
    onQueryChanged(data.value)
  }

  const onToggleVisibleSearchBar = () => {
    setIsHiddenSearchBar(!isHiddenSearchBar)
  }

  const onCloseSearchBar = () => {
    setIsHiddenSearchBar(true)
  }

  const handleOnInput = (data) => {
    setValue(data.value)
    // if id doesn't exist it means user type own text
    // and didn't use suggestion
    if (!data.id) suggest(data.value)
  }

  // called only while isHidden, as in the package (60 §6 row 3, Q-047)
  // eslint-disable-next-line react-hooks/rules-of-hooks
  if (propsIsHidden) useOutsideClick(searchInputRef, onCloseSearchBar)

  return (
    <>
      {!isHiddenSearchBar && (
        <AppBar.Item
          className={classNames.use(
            headerClassNames.searchBarItem,
            appBarItemClassName
          )}
          ref={searchInputRef}
          {...restAppBarItemProps}
        >
          <Select
            id="app-bar-search"
            value={value}
            variant="pure"
            onChange={handleOnChange}
            onInput={handleOnInput}
            changeOnBlur={changeOnBlur || width < 500}
            className={classNames.use(headerClassNames.select, selectClassName)}
            useAdvancedSearch={useAdvancedSearch}
            appendText={useAdvancedSearch && 'How to search?'}
            {...restSearchBarProps}
          >
            {suggestions.map((el) => (
              <Select.Option
                key={el.id}
                id={el.id}
                value={el.value}
                icon={el.icon}
              >
                {el.value}
              </Select.Option>
            ))}
          </Select>
        </AppBar.Item>
      )}
      {isHiddenSearchBar && (
        <AppBar.Item
          className={classNames.use(
            headerClassNames.searchBarItem,
            headerClassNames.searchBarItemIcon
          )}
        >
          <Button
            className={headerClassNames.searchBarItemIconButton}
            onClick={onToggleVisibleSearchBar}
          >
            <Icon src="#magnify" alt="Search icon" />
          </Button>
        </AppBar.Item>
      )}
    </>
  )
}

const SearchBarOrEmpty = () => {
  const searchBarConfig = useSearchBar()

  if (!searchBarConfig) return null
  return <SearchBar />
}
SearchBarOrEmpty.displayName = 'SearchBarOrEmpty'

export default SearchBarOrEmpty

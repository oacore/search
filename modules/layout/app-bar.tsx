import React from 'react'
// The header is core-ui's Header (@oacore/core-ui/site), shared with the
// about site: default menus and plain `a` links (the menu links are relative
// and go to the about site on the same host, never through next/link).
// Search passes its own search bar, configured by the pages through
// Header.useSearchBar, as the header's search slot.
import { Header } from '@oacore/core-ui/site'

import SearchHeader from 'components/layout/header'

const SearchAppBar = ({ className, elevated = true }: any) => {
  const searchBar = SearchHeader.useSearchBar()

  return (
    <Header
      id="header"
      className={className}
      elevated={elevated}
      searchSlot={searchBar ? <SearchHeader.SearchBar /> : null}
    />
  )
}

export default SearchAppBar

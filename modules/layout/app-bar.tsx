import React from 'react'

import Header from 'components/layout/header'

const SearchAppBar = ({ className, ...restProps }: any) => (
  <Header id="header" className={className} {...restProps} />
)

export default SearchAppBar

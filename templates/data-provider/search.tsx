import React, { useState } from 'react'

import Select from 'components/common/select'

const DataProviderOutputsSearch = ({
  initQuery = '',
  onQueryChanged,
  ...restProps
}: any) => {
  const [value, setValue] = useState(initQuery)

  const handleOnChange = (data?: any) => {
    if (onQueryChanged != null) onQueryChanged(data.value)
  }

  const handleOnInput = (data?: any) => {
    setValue(data.value)
  }

  return (
    <Select
      id="data-providers-outputs-select"
      value={value}
      label="Search"
      onChange={handleOnChange}
      onInput={handleOnInput}
      prependIcon="#magnify"
      {...restProps}
    />
  )
}

export default DataProviderOutputsSearch

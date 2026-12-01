// DU-08 advanced search, ported from @oacore/design
// src/modules/header/advanced-search.jsx (bbc35a0; no vendor/CHANGES.md row):
// a memo of an anonymous function, the wrapper class undefined as in the lib.
// Icon is the port; Button is the DU-03 antd unit (7.2.DU-03).
// ./advanced-search.css (the global ul reset, 60 §6 row 5, Q-068) is imported
// by styles/global/index.css at the place of the package's file
import React, { memo } from 'react'

import { advancedSearchClassNames } from './class-names'

import Icon from 'components/common/icon'
import Button from 'components/common/button'

const ACTION_BUTTONS_VALUES = ['doi', 'title', 'oai', 'issn']

const AdvancedSearch: any = memo(
  ({ isVisible, onClose, setSearchValue, inputRef }: any) => {
    const handleActionButtonClick = (value: string) => {
      const inputValue = `${value}:" "`
      setSearchValue({ value: inputValue })
      inputRef.current.focus()
      onClose()
    }

    return (
      <div className={advancedSearchClassNames.wrapper}>
        {isVisible && (
          <div className={advancedSearchClassNames.container}>
            <p className={advancedSearchClassNames.title}>
              You are able to search across all fields including title,
              abstract, authors and full text (to find out about all the fields
              that you can search, please refer to the{' '}
              <a href="https://api.core.ac.uk/docs/v3">API documentation</a>).
            </p>
            <Button
              className={advancedSearchClassNames.clearOutButton}
              type="button"
              onClick={onClose}
            >
              <Icon src="#window-close" />
            </Button>
            <p className={advancedSearchClassNames.subtitle}>
              To refine your searches you can use:
            </p>
            <ul className={advancedSearchClassNames.variants}>
              <li className={advancedSearchClassNames.variant}>
                <span>&quot; &quot;</span> - to specify exact matching
              </li>
              <li className={advancedSearchClassNames.variant}>
                <span>AND, OR</span> - to add logic to to your search
              </li>
              <li className={advancedSearchClassNames.variant}>
                <span>( )</span> - to group your search terms
              </li>
              <li className={advancedSearchClassNames.variant}>
                <span>property_name:&quot;value&quot;</span> - a value for a
                specific property, e.g.{' '}
                <i>title:”Connecting Repositories”, doi:”10...”</i>
              </li>
              <li className={advancedSearchClassNames.variant}>
                <span>
                  {'>'}
                  {'<='}
                </span>{' '}
                - to query on numeric fields, e.g. <i>year&gt;2020</i>
              </li>
              <li className={advancedSearchClassNames.variant}>
                <span>_exists_:&quot;field_name&quot;</span> - to get all the
                records that have a certain field e.g. _exists_:issn
              </li>
            </ul>
            <p className={advancedSearchClassNames.subtitle}>
              To get you started quickly follow this links to prefill your
              search box:
            </p>
            <ul className={advancedSearchClassNames.buttons}>
              {ACTION_BUTTONS_VALUES.map((value) => (
                <li
                  key={value}
                  className={advancedSearchClassNames.buttonContainer}
                >
                  <Button
                    variant="outlined"
                    onClick={() => handleActionButtonClick(value)}
                  >
                    search by {value}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )
  }
)

export default AdvancedSearch

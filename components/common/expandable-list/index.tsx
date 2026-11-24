// DU-22 ExpandableList, ported from @oacore/design src/elements/
// expandable-list/expandable-list.jsx (bbc35a0; no vendor/CHANGES.md row).
// The package calls useCallback after the early return (60 §6 row 9, Q-047):
// a mounted list that crossed 4 children crashed with React #310 (Q-074 b).
// Here the hook runs before the early return. The show-more button is the
// DU-03 antd Button (7.2.DU-03)
import React, { useState, useEffect, useRef, useCallback } from 'react'

import expandableListClassNames from './class-names'

import * as classNames from 'components/common/class-names/namespace'
import Button from 'components/common/button'

const ExpandableListItem = ({ children, ...htmlProps }: any) => (
  <li {...htmlProps}>{children}</li>
)

const ExpandableList = ({ children, className, ...htmlProps }: any) => {
  const showMoreRef = useRef<any>(null)
  const [isExpanded, setIsExpanded] = useState(false)

  useEffect(() => {
    if (isExpanded) {
      try {
        showMoreRef.current.parentElement.nextElementSibling.firstChild.focus()
        // the package names the unused binding
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {
        // ignore error when element is not focusable,
        // i.e. element is for example just text node
      }
    }
  }, [isExpanded])

  const handleButtonClick = useCallback(() => {
    if (!isExpanded) setIsExpanded(true)
  }, [isExpanded])

  const childrenArray: any[] = React.Children.toArray(children)

  if (childrenArray.length <= 4) {
    return (
      <ol
        className={classNames
          .use(expandableListClassNames.list)
          .join(className)}
        {...htmlProps}
      >
        {childrenArray}
      </ol>
    )
  }

  return (
    <ol
      className={classNames.use(expandableListClassNames.list).join(className)}
      {...htmlProps}
    >
      {React.cloneElement(childrenArray[0], {
        'aria-setsize': childrenArray.length,
      })}
      {React.cloneElement(childrenArray[1], {
        'aria-setsize': childrenArray.length,
      })}
      <li
        aria-setsize={childrenArray.length}
        className={classNames.use(
          expandableListClassNames.showMore,
          isExpanded && expandableListClassNames.hide
        )}
      >
        <Button
          ref={showMoreRef}
          onFocus={handleButtonClick}
          /* onFocus doesn't work in Safari hence additional listener */
          onClick={handleButtonClick}
          title="Show more"
        >
          +{childrenArray.length - 2}&nbsp;more
        </Button>
      </li>
      {childrenArray.slice(2).map((el) =>
        React.cloneElement(el, {
          'aria-setsize': childrenArray.length,
          'className': classNames.use(
            !isExpanded && expandableListClassNames.hide,
            el.props.className
          ),
        })
      )}
    </ol>
  )
}

ExpandableList.displayName = 'ExpandableList'
ExpandableListItem.displayName = 'ExpandableList.Item'

ExpandableList.Item = ExpandableListItem

export default ExpandableList

// DU-12 MetadataList.Item, ported from @oacore/design src/elements/
// metadata-list/metadata-list-item.jsx (bbc35a0; no vendor/CHANGES.md row).
// The class names are the frozen CSS-module names the package renders.
// prop-types comes with @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React from 'react'

import metadataListClassNames from './class-names'

import * as classNames from 'components/common/class-names/namespace'

const MetaDataListItem = ({
  children,
  label,
  id,
  className,
  itemProp = null,
  itemScope = null,
  itemType = null,
  ...htmlProps
}: any) => (
  <div
    className={classNames
      .use(
        metadataListClassNames.group,
        children == null && metadataListClassNames.empty
      )
      .join(className)}
    {...htmlProps}
  >
    <dt id={`${id}-title`}>{label}</dt>
    <dd aria-labelledby={`${id}-title`} {...{ itemProp, itemScope, itemType }}>
      {children}
    </dd>
  </div>
)

MetaDataListItem.displayName = 'MetaDataList.Item'

MetaDataListItem.propTypes = {
  /**
   * Unique identifier
   */
  id: PropTypes.string.isRequired,
  /**
   *  Description of the item
   */
  label: PropTypes.string.isRequired,
  /**
   * Microdata of the item
   */
  // the package declares no default props
  // eslint-disable-next-line react/require-default-props
  itemProp: PropTypes.string,
  /**
   *  Microdata of the item
   */
  // the package declares no default props
  // eslint-disable-next-line react/require-default-props
  itemScope: PropTypes.string,
  /**
   *  Microdata of the item
   */
  // the package declares no default props
  // eslint-disable-next-line react/require-default-props
  itemType: PropTypes.string,
}

export default MetaDataListItem

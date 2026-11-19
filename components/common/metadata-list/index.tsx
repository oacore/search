// DU-12 MetadataList, ported from @oacore/design src/elements/metadata-list/
// metadata-list.jsx (bbc35a0; no vendor/CHANGES.md row). The statics keep the
// package's order: displayName, Item, propTypes. prop-types comes with
// @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React from 'react'

import metadataListClassNames from './class-names'
import MetaDataListItem from './metadata-list-item'

import * as classNames from 'components/common/class-names/namespace'

const MetadataList = ({ children, className, ...htmlProps }: any) => (
  <dl
    className={classNames.use(metadataListClassNames.list).join(className)}
    {...htmlProps}
  >
    {children}
  </dl>
)

MetadataList.displayName = 'MetadataList'

MetadataList.Item = MetaDataListItem

MetadataList.propTypes = {
  /**
   *  Instance of `MetadataList.Item`
   */
  children: PropTypes.node.isRequired,
  // the package declares no default for className
  // eslint-disable-next-line react/require-default-props
  className: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.instanceOf(classNames.default),
  ]),
}

export default MetadataList

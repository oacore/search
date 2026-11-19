// prop-types comes with @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React, { memo } from 'react'

import { selectClassNames } from './class-names'

import * as classNames from 'components/common/class-names/namespace'
import Icon from 'components/common/icon'

const Option: any = memo(
  ({
    id,
    children,
    selected,
    icon,
    className,
    // taken out of the props spread, as in the package
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    customValue,
    ...restProps
  }: any) => (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      className={classNames
        .use({
          [selectClassNames.option]: true,
          [selectClassNames.optionSelected]: selected,
        })
        .join(className)}
      tabIndex={'-1' as any}
      {...restProps}
    >
      {icon && (
        <span className={selectClassNames.optionIcon}>
          <Icon src={icon} />
        </span>
      )}
      <span className={selectClassNames.optionValue}>{children}</span>
    </li>
  )
)

Option.displayName = 'SelectOption'

// the package declares no defaults for the optional props
/* eslint-disable react/require-default-props */
Option.propTypes = {
  /* Unique ID of option */
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  /* Custom classname applied on option */
  className: PropTypes.string,
  /* Icon to prepend before option value */
  icon: PropTypes.string,
  /* Indicates whether option is selected or not. This props gets overridden
   * by select component
   */
  selected: PropTypes.bool,
  /* Use this prop for clean select */
  customValue: PropTypes.bool,
}
/* eslint-enable react/require-default-props */

export default Option

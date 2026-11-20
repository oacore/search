// LogoGroup, ported from @oacore/design src/elements/logo/group.jsx (bbc35a0;
// no vendor/CHANGES.md row) when the package left (7.F, CS-DSN-7). The class
// name is the frozen CSS-module name the package renders;
// styles/global/elements/logo/group.css holds its rules
import React from 'react'

import * as classNames from 'components/common/class-names/namespace'

const LOGO_GROUP = 'group-group-2Ka5T'

const LogoGroup = ({ children, className }: any) => (
  <div className={classNames.use(LOGO_GROUP).join(className)}>{children}</div>
)

LogoGroup.displayName = 'LogoGroup'

export default LogoGroup

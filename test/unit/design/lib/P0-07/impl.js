// T-417 implementation loader (P0-07). The design contract is one census run
// against the implementation of the 19 design components and `classNames` the
// app uses: the 7.1 ports and the 7.2 antd units, through
// the import paths the app uses (findings/04 §1a). Its census must equal the
// package reference recorded before 7.1 (T-417 c3). The package run
// (IMPL=design) and the separate port run were retired at 7.F (80 §5 item 1),
// and the package itself left at 7.F (CS-DSN-7): every unit is loaded from
// components/.
//
// The 7.1 ports: DU-01 classNames (components/common/class-names/namespace and
// components/common/class-names), DU-02 Icon, DU-14 LoadingBar, DU-12
// MetadataList, DU-22 ExpandableList, DU-20 MathMarkdown, DU-19 Histoslider,
// DU-16 SearchResult, DU-08 Select and DU-10 DesignProvider. The 7.2 antd
// units: DU-21 ProgressSpinner (Spin), DU-13 DataProviderLogo (Avatar), DU-03
// Button (Button), DU-05 Link (Typography.Link), DU-04 Card (Card.Grid),
// DU-11 Popover (Popover), DU-06 Modal (Modal), DU-07 Form and TextField
// (Form and Input) and DU-15 Fieldset (Radio.Group).
// The site chrome left the contract: the DU-09 Header, DU-17 Cookies,
// CookiesProvider and useCookie and the DU-18 Footer were replaced by core-ui's
// Header, SiteCookiesPopup with its cookie hooks and Footer
// (@oacore/core-ui/site, shared with the about site). components/layout/header
// keeps only search's own search bar and Header.useSearchBar, which the
// T-417 direct tests still load (lib/P0-07/units.jsx HeaderPage).

// the app import paths, in the order the 7.1 and 7.2 loaders required them
const ORDER = [
  'components/common/class-names/namespace',
  'components/common/class-names',
  'components/common/icon',
  'components/common/loading-bar',
  'components/common/metadata-list',
  'components/common/expandable-list',
  'components/common/math-markdown',
  'components/common/histoslider',
  'components/common/search-result',
  'components/common/select',
  'components/layout/design-provider',
  'components/common/progress-spinner',
  'components/common/data-provider-logo',
  'components/common/button',
  'components/common/link',
  'components/common/card',
  'components/common/popover',
  'components/common/modal',
  'components/common/form',
  'components/common/fieldset',
]

// the app import path of each unit and the export the app reads (c1)
const APP_PATHS = {
  Button: ['components/common/button', 'default'],
  Card: ['components/common/card', 'default'],
  DataProviderLogo: ['components/common/data-provider-logo', 'default'],
  DesignProvider: ['components/layout/design-provider', 'DesignProvider'],
  ExpandableList: ['components/common/expandable-list', 'default'],
  Fieldset: ['components/common/fieldset', 'default'],
  Form: ['components/common/form', 'default'],
  Histoslider: ['components/common/histoslider', 'default'],
  Icon: ['components/common/icon', 'default'],
  Link: ['components/common/link', 'default'],
  LoadingBar: ['components/common/loading-bar', 'default'],
  MathMarkdown: ['components/common/math-markdown', 'default'],
  MetadataList: ['components/common/metadata-list', 'default'],
  Modal: ['components/common/modal', 'default'],
  Popover: ['components/common/popover', 'default'],
  ProgressSpinner: ['components/common/progress-spinner', 'default'],
  SearchResult: ['components/common/search-result', 'default'],
  Select: ['components/common/select', 'default'],
  TextField: ['components/common/form', 'TextField'],
}

const antd = () => {
  const paths = {}
  for (const request of ORDER) paths[request] = require(request)
  const components = Object.fromEntries(
    Object.entries(APP_PATHS).map(([name, [request, key]]) => [
      name,
      paths[request][key],
    ])
  )
  const classNamesModule = paths['components/common/class-names']
  return {
    name: 'antd',
    paths,
    appPaths: APP_PATHS,
    components,
    classNamesNamespace: paths['components/common/class-names/namespace'],
    classNamesDefault: classNamesModule.default,
  }
}

// T417_IMPL may only name the one implementation left
const IMPL = 'antd'

const implName = (env = process.env) => {
  const name = env.T417_IMPL || IMPL
  if (name !== IMPL) {
    throw new Error(
      `T-417: unknown implementation "${name}" (only ${IMPL}; the package and port runs were retired at 7.F)`
    )
  }
  return name
}

const loadImpl = (name = implName()) => {
  implName({ T417_IMPL: name })
  return antd()
}

module.exports = { loadImpl, implName }

// T-417 implementation loader (P0-07). The design contract is one census run
// against an implementation of the 23 design components, `useCookie` and
// `classNames`. IMPL selects it: `design` = the installed @oacore/design
// package, loaded through the exact import paths the app uses
// (findings/04 §1a). The copy (W0.5, W5), each port (7.1) and each antd unit
// (7.2) add their own entry here and must give a census identical to the
// package reference recorded by `RECORD=1` (T-417 c3).
const IMPLS = {
  design: () => {
    const root = require('@oacore/design')
    const lib = require('@oacore/design/lib')
    const elements = require('@oacore/design/lib/elements')
    const modules = require('@oacore/design/lib/modules')
    const utils = require('@oacore/design/lib/utils')
    const classNamesModule = require('@oacore/design/lib/utils/class-names')
    const iconModule = require('@oacore/design/lib/elements/icon')
    const logoModule = require('@oacore/design/lib/elements/logo')
    return {
      name: 'design',
      // the compiled package: its CSS (60 §6 rows 5, 6, 11, 15), its own
      // icon config (row 16) and the files the server runs
      root: require('path').dirname(
        require.resolve('@oacore/design/package.json')
      ),
      // every import path of the app, for the identity checks of c1
      paths: {
        '@oacore/design': root,
        '@oacore/design/lib': lib,
        '@oacore/design/lib/elements': elements,
        '@oacore/design/lib/modules': modules,
        '@oacore/design/lib/utils': utils,
        '@oacore/design/lib/utils/class-names': classNamesModule,
        '@oacore/design/lib/elements/icon': iconModule,
        '@oacore/design/lib/elements/logo': logoModule,
      },
      // the 23 components (findings/04 §0) as the app imports them
      components: {
        Button: root.Button,
        Card: root.Card,
        Cookies: root.Cookies,
        CookiesProvider: root.CookiesProvider,
        DataProviderLogo: root.DataProviderLogo,
        DesignProvider: root.DesignProvider,
        ExpandableList: root.ExpandableList,
        Fieldset: root.Fieldset,
        Footer: root.Footer,
        Form: root.Form,
        Header: root.Header,
        Histoslider: elements.Histoslider,
        Icon: root.Icon,
        Link: root.Link,
        LoadingBar: root.LoadingBar,
        MathMarkdown: elements.MathMarkdown,
        MetadataList: root.MetadataList,
        Modal: root.Modal,
        Popover: modules.Popover,
        ProgressSpinner: elements.ProgressSpinner,
        SearchResult: root.SearchResult,
        Select: root.Select,
        TextField: root.TextField,
      },
      useCookie: root.useCookie,
      // both shapes (60 §6 row 13): the namespace of `/lib/utils` and the
      // default class of `/lib/utils/class-names`
      classNamesNamespace: utils.classNames,
      classNamesDefault: classNamesModule.default,
    }
  },
}

// `port` = the package with the 7.1 ports in place of their units, through
// the paths the app now imports them from: DU-01 classNames
// (components/common/class-names/namespace and components/common/class-names),
// DU-02 Icon (components/common/icon, in place of Icon in every barrel and of
// lib/elements/icon), DU-14 LoadingBar (components/common/loading-bar, in
// place of LoadingBar in every barrel), DU-12 MetadataList
// (components/common/metadata-list, in place of MetadataList in every barrel),
// DU-22 ExpandableList (components/common/expandable-list, in place of
// ExpandableList in every barrel), DU-20 MathMarkdown
// (components/common/math-markdown, in place of MathMarkdown in every barrel),
// DU-19 Histoslider (components/common/histoslider, in place of Histoslider in
// every barrel), DU-16 SearchResult (components/common/search-result, in place
// of SearchResult in every barrel), DU-17 Cookies, CookiesProvider and
// useCookie (components/common/cookies, its cookies-provider and use-cookies,
// in place of them in the root and lib/elements barrels), DU-18 Footer
// (components/layout/footer, in place of Footer in every barrel), DU-08
// Select (components/common/select), DU-09 Header (components/layout/header)
// and DU-10 DesignProvider (components/layout/design-provider), in place of
// them in every barrel (one context, 60 §8 trap 9)
IMPLS.port = () => {
  const design = IMPLS.design()
  const classNamesNamespace = require('components/common/class-names/namespace')
  const classNamesModule = require('components/common/class-names')
  const iconModule = require('components/common/icon')
  const Icon = iconModule.default
  const LoadingBar = require('components/common/loading-bar').default
  const MetadataList = require('components/common/metadata-list').default
  const ExpandableList = require('components/common/expandable-list').default
  const MathMarkdown = require('components/common/math-markdown').default
  const Histoslider = require('components/common/histoslider').default
  const SearchResult = require('components/common/search-result').default
  const Cookies = require('components/common/cookies').default
  const CookiesProvider =
    require('components/common/cookies/cookies-provider').default
  const { useCookie } = require('components/common/cookies/use-cookies')
  const Footer = require('components/layout/footer').default
  const Select = require('components/common/select').default
  const Header = require('components/layout/header').default
  const { DesignProvider } = require('components/layout/design-provider')
  const root = {
    ...design.paths['@oacore/design'],
    Icon,
    LoadingBar,
    MetadataList,
    ExpandableList,
    MathMarkdown,
    Histoslider,
    SearchResult,
    Cookies,
    CookiesProvider,
    useCookie,
    Footer,
    Select,
    Header,
    DesignProvider,
  }
  return {
    ...design,
    name: 'port',
    paths: {
      ...design.paths,
      '@oacore/design': root,
      '@oacore/design/lib': root,
      '@oacore/design/lib/elements': {
        ...design.paths['@oacore/design/lib/elements'],
        Icon,
        LoadingBar,
        MetadataList,
        ExpandableList,
        MathMarkdown,
        Histoslider,
        Cookies,
        CookiesProvider,
        Footer,
      },
      '@oacore/design/lib/modules': {
        ...design.paths['@oacore/design/lib/modules'],
        SearchResult,
        Select,
        Header,
      },
      '@oacore/design/lib/elements/icon': iconModule,
      '@oacore/design/lib/utils': {
        ...design.paths['@oacore/design/lib/utils'],
        classNames: classNamesNamespace,
      },
      '@oacore/design/lib/utils/class-names': classNamesModule,
    },
    components: {
      ...design.components,
      Icon,
      LoadingBar,
      MetadataList,
      ExpandableList,
      MathMarkdown,
      Histoslider,
      SearchResult,
      Cookies,
      CookiesProvider,
      Footer,
      Select,
      Header,
      DesignProvider,
    },
    useCookie,
    classNamesNamespace,
    classNamesDefault: classNamesModule.default,
  }
}

// `antd` = the ports with the 7.2 antd units in place of theirs, through the
// paths the app imports them from: DU-21 ProgressSpinner on antd Spin
// (components/common/progress-spinner, in place of ProgressSpinner in every
// barrel), DU-13 DataProviderLogo on antd Avatar
// (components/common/data-provider-logo, in place of DataProviderLogo in every
// barrel and in lib/elements/logo), DU-03 Button on antd Button
// (components/common/button, in place of Button in every barrel), DU-05
// Link on antd Typography.Link (components/common/link, in place of Link in
// every barrel and of lib/elements/link) and DU-04 Card on antd Card.Grid
// (components/common/card, in place of Card in every barrel), DU-11
// Popover on antd Popover (components/common/popover, in place of Popover in
// every barrel), DU-06 Modal on antd Modal (components/common/modal, in
// place of Modal in every barrel) and DU-07 Form and TextField on antd Form
// and Input (components/common/form, in place of Form and TextField in every
// barrel) and DU-15 Fieldset on antd Radio.Group (components/common/fieldset,
// in place of Fieldset in every barrel)
IMPLS.antd = () => {
  const port = IMPLS.port()
  const ProgressSpinner = require('components/common/progress-spinner').default
  const DataProviderLogo =
    require('components/common/data-provider-logo').default
  const Button = require('components/common/button').default
  const linkModule = require('components/common/link')
  const Link = linkModule.default
  const Card = require('components/common/card').default
  const Popover = require('components/common/popover').default
  const Modal = require('components/common/modal').default
  const formModule = require('components/common/form')
  const Form = formModule.default
  const { TextField } = formModule
  const Fieldset = require('components/common/fieldset').default
  const root = {
    ...port.paths['@oacore/design'],
    ProgressSpinner,
    DataProviderLogo,
    Button,
    Link,
    Card,
    Popover,
    Modal,
    Form,
    TextField,
    Fieldset,
  }
  return {
    ...port,
    name: 'antd',
    paths: {
      ...port.paths,
      '@oacore/design': root,
      '@oacore/design/lib': root,
      '@oacore/design/lib/elements': {
        ...port.paths['@oacore/design/lib/elements'],
        ProgressSpinner,
        DataProviderLogo,
        Button,
        Link,
        Card,
        Form,
        TextField,
        Fieldset,
      },
      '@oacore/design/lib/modules': {
        ...port.paths['@oacore/design/lib/modules'],
        Popover,
        Modal,
      },
      '@oacore/design/lib/elements/link': linkModule,
      '@oacore/design/lib/elements/logo': {
        ...port.paths['@oacore/design/lib/elements/logo'],
        DataProviderLogo,
      },
    },
    components: {
      ...port.components,
      ProgressSpinner,
      DataProviderLogo,
      Button,
      Link,
      Card,
      Popover,
      Modal,
      Form,
      TextField,
      Fieldset,
    },
  }
}

const IMPL_NAMES = Object.keys(IMPLS)

const implName = (env = process.env) => env.T417_IMPL || 'design'

const loadImpl = (name = implName()) => {
  if (!IMPLS[name]) {
    throw new Error(
      `T-417: unknown implementation "${name}" (known: ${IMPL_NAMES.join(
        ', '
      )})`
    )
  }
  return IMPLS[name]()
}

module.exports = { loadImpl, implName, IMPL_NAMES }
